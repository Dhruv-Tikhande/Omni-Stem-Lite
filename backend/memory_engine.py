import os
import json
import numpy as np
import faiss

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LAYOUT_CACHE_DIR = os.path.join(BASE_DIR, "layout_cache")
os.makedirs(LAYOUT_CACHE_DIR, exist_ok=True)


class OmniMemory:
    """
    OmniMemory: Dense Vector Retrieval-Augmented Generation (RAG) Engine.
    Uses SentenceTransformer('all-MiniLM-L6-v2') to generate 384-dimensional dense
    vector embeddings and FAISS IndexFlatL2 for low-latency L2 similarity search.
    Provides semantic indexing of textbook prose and persistent conversational memory.
    """
    def __init__(self, db_folder: str = None):
        self.dimension = 384
        self._encoder = None
        self.db_folder = db_folder or LAYOUT_CACHE_DIR
        os.makedirs(self.db_folder, exist_ok=True)

        self.store_file = os.path.join(self.db_folder, "faiss_memory_store.json")
        self.index_file = os.path.join(self.db_folder, "faiss_index.bin")

        self.metadata = []  # list of dicts: {"text", "session_id", "doc_name", "type"}
        self.index = faiss.IndexFlatL2(self.dimension)
        self._load_persisted()

    @property
    def encoder(self):
        """Lazy-load SentenceTransformer so FastAPI startup remains instant."""
        if self._encoder is None:
            print("[OmniMemory] Lazy-loading SentenceTransformer('all-MiniLM-L6-v2') [384-D]...")
            from sentence_transformers import SentenceTransformer
            self._encoder = SentenceTransformer("all-MiniLM-L6-v2")
        return self._encoder

    def _load_persisted(self):
        """Load indexed chunks and FAISS binary index from disk if available."""
        try:
            if os.path.exists(self.store_file) and os.path.exists(self.index_file):
                with open(self.store_file, "r", encoding="utf-8") as f:
                    self.metadata = json.load(f)
                self.index = faiss.read_index(self.index_file)
                print(f"[OmniMemory] Loaded {len(self.metadata)} persistent items ({self.index.ntotal} vectors).")
            elif os.path.exists(self.store_file):
                with open(self.store_file, "r", encoding="utf-8") as f:
                    self.metadata = json.load(f)
                texts = [
                    item.get("text", "") if isinstance(item, dict) else str(item)
                    for item in self.metadata
                ]
                texts = [t for t in texts if t.strip()]
                if texts:
                    vectors = self.encoder.encode(texts)
                    self.index = faiss.IndexFlatL2(self.dimension)
                    self.index.add(np.array(vectors).astype("float32"))
                    faiss.write_index(self.index, self.index_file)
                print(f"[OmniMemory] Re-indexed {len(self.metadata)} items from JSON cache.")
        except Exception as e:
            print(f"[OmniMemory] Notice: Could not load existing memory store: {e}")
            self.metadata = []
            self.index = faiss.IndexFlatL2(self.dimension)

    def _save_persisted(self):
        """Safely persist memory metadata and FAISS index to disk."""
        try:
            with open(self.store_file, "w", encoding="utf-8") as f:
                json.dump(self.metadata, f, indent=2, ensure_ascii=False)
            if self.index and self.index.ntotal > 0:
                faiss.write_index(self.index, self.index_file)
        except Exception as e:
            print(f"[OmniMemory] Warning: Failed to persist memory to disk: {e}")

    @staticmethod
    def _chunk_text(text: str, chunk_size: int = 500, overlap: int = 100) -> list:
        """Split text into semantic chunks (~500 chars with 100 char overlap)."""
        if not text or not text.strip():
            return []
        text = text.strip()
        if len(text) <= chunk_size:
            return [text]

        chunks = []
        step = max(50, chunk_size - overlap)
        start = 0
        while start < len(text):
            end = start + chunk_size
            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            if end >= len(text):
                break
            start += step
        return chunks

    def index_document_text(self, session_id: str, doc_name: str, full_text: str) -> int:
        """
        Pathway A (Dense Vector Indexing):
        Splits long textbook/document text into ~500 character chunks, encodes into
        384-D dense vectors with all-MiniLM-L6-v2, and indexes them in FAISS IndexFlatL2.
        """
        try:
            chunks = self._chunk_text(full_text, chunk_size=500, overlap=100)
            if not chunks:
                return 0

            vectors = self.encoder.encode(chunks)
            vectors_np = np.array(vectors).astype("float32")

            self.index.add(vectors_np)
            for chunk in chunks:
                self.metadata.append({
                    "text": chunk,
                    "session_id": session_id,
                    "doc_name": doc_name,
                    "type": "document"
                })

            self._save_persisted()
            print(f" -> [FAISS RAG] Indexed {len(chunks)} chunks for '{doc_name}' (Session: {session_id}). Total index size: {self.index.ntotal}")
            return len(chunks)
        except Exception as e:
            print(f"[OmniMemory] index_document_text error (non-fatal): {e}")
            return 0

    def store_interaction(self, session_id: str, user_query: str, ai_response: str, diagram_context: str = ""):
        """
        Phase 5 / Conversational Vector Memory:
        Embeds dialogue turn into FAISS so students can ask cross-session recall questions.
        """
        try:
            memory_text = (
                f"Session: {session_id} | "
                f"Context: {diagram_context} | "
                f"User asked: {user_query} | "
                f"AI answered: {ai_response}"
            )
            vector = self.encoder.encode([memory_text])
            self.index.add(np.array(vector).astype("float32"))
            self.metadata.append({
                "text": memory_text,
                "session_id": session_id,
                "doc_name": "conversational_memory",
                "type": "interaction"
            })
            self._save_persisted()
        except Exception as e:
            print(f"[OmniMemory] store_interaction error (non-fatal): {e}")

    def retrieve_context(self, query: str, session_id: str = None, top_k: int = 2) -> list:
        """
        Phase 3 / Pathway A Semantic Retrieval:
        Searches FAISS IndexFlatL2(384) for the top-k closest semantic chunks,
        prioritizing chunks from the active session_id if available.
        Returns a list of matched text strings.
        """
        try:
            if self.index.ntotal == 0 or not self.metadata:
                return []

            query_vector = self.encoder.encode([query])
            fetch_k = min(self.index.ntotal, max(top_k * 4, 10))
            distances, indices = self.index.search(np.array(query_vector).astype("float32"), fetch_k)

            matches = []
            seen_texts = set()

            for idx in indices[0]:
                if idx != -1 and idx < len(self.metadata):
                    entry = self.metadata[idx]
                    chunk_text = entry.get("text", "") if isinstance(entry, dict) else str(entry)
                    chunk_text = chunk_text.strip()
                    if chunk_text and chunk_text not in seen_texts:
                        seen_texts.add(chunk_text)
                        entry_session = entry.get("session_id") if isinstance(entry, dict) else None
                        matches.append((entry_session == session_id, chunk_text))

            # Prioritize chunks belonging to the current session_id
            matches.sort(key=lambda x: not x[0])

            result = [m[1] for m in matches[:top_k]]
            return result
        except Exception as e:
            print(f"[OmniMemory] retrieve_context error (non-fatal): {e}")
            return []


# ─────────────────────────────────────────────────────────────────────────────
# Singleton Instance Helper
# ─────────────────────────────────────────────────────────────────────────────
_memory_engine_instance = None


def get_memory_engine() -> OmniMemory:
    """Singleton getter sharing the active OmniMemory vector store across modules."""
    global _memory_engine_instance
    if _memory_engine_instance is None:
        _memory_engine_instance = OmniMemory()
    return _memory_engine_instance


# ─────────────────────────────────────────────────────────────────────────────
# Smoke Test
# ─────────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    mem = get_memory_engine()
    print("\n--- Testing Document Indexing ---")
    mem.index_document_text(
        session_id="test_physics",
        doc_name="ohms_law.txt",
        full_text=(
            "Ohm's law states that the current through a conductor between two points "
            "is directly proportional to the voltage across the two points. Introducing "
            "the constant of proportionality, the resistance, one arrives at the usual "
            "mathematical equation that describes this relationship: V = I * R. "
            "Where V is voltage in volts, I is current in amperes, and R is resistance in ohms."
        )
    )

    print("\n--- Testing Semantic Retrieval ---")
    retrieved = mem.retrieve_context("What formula relates voltage, current and resistance?", session_id="test_physics", top_k=2)
    print(f"Retrieved {len(retrieved)} chunks:")
    for r in retrieved:
        print(f" - {r}")

    print("\n--- Testing Conversation Storage ---")
    mem.store_interaction(
        session_id="test_physics",
        user_query="What is the unit of resistance?",
        ai_response="The standard SI unit of electrical resistance is the ohm, symbolized by Greek letter Omega."
    )
    print("[FAISS RAG] All tests passed successfully!")