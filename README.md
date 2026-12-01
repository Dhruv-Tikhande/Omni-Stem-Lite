# Omni-STEM Lite

> **An AI-powered STEM accessibility assistant for visually impaired students.**  
> Upload documents, diagrams, or images — ask questions via text or Push-to-Talk voice — and get spoken-language explanations grounded in your material.

---

## Overview

Omni-STEM Lite is a full-stack AI accessibility tutoring application designed for visually impaired STEM students. It bridges the gap between complex visual STEM materials (circuit diagrams, biology illustrations, physics graphs, math equations, tables) and students who cannot see them.

It uses a **two-stage anti-hallucination AI pipeline** paired with **FAISS dense-vector RAG** and a **voice-first accessible React Studio**:

1. **Stage 1 — Vision Extraction (`fast_model_engine.py`)**: Extracts all visible text, labels, numbers, units, objects, wiring/connections, spatial relationships, and uncertainties into a strict structured JSON schema (`OMNI_STEM_SCHEMA`) using GroqCloud Vision (`qwen/qwen3.8-27b`).
2. **Stage 2 — Spoken Reasoning (`reasoning_engine.py`)**: Reads the structured JSON + FAISS-retrieved textbook prose (never the raw image) and generates spoken-language explanations, spatial walkthroughs, and step-by-step calculations using GroqCloud (`openai/gpt-oss-20b`).

---

## Architecture

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                        React + Vite Frontend (:3000)                     │
│  Sidebar (sessions, upload) │ NeonVoiceOrb │ Chat & AudioPlayer │ PTT   │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ HTTP REST (FastAPI on :8000)
┌────────────────────────────────────▼─────────────────────────────────────┐
│                           FastAPI Backend                                │
│                                                                          │
│  ┌────────────────────┐   ┌────────────────────┐   ┌──────────────────┐  │
│  │  Ingestion Engine  │   │  Reasoning Engine  │   │   Voice Layer    │  │
│  │  PDF / DOCX / Img  │   │   GroqCloud LLM    │   │ Whisper + gTTS   │  │
│  └─────────┬──────────┘   └─────────┬──────────┘   └──────────────────┘  │
│            │                        │                                    │
│  ┌─────────▼──────────┐   ┌─────────▼──────────┐   ┌──────────────────┐  │
│  │ Fast Model Engine  │   │   Memory Engine    │   │  Session Store   │  │
│  │ (Groq Vision JSON) │   │ (FAISS + MiniLM)   │   │  (backend/chats) │  │
│  └────────────────────┘   └────────────────────┘   └──────────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Features

### Document & Diagram Ingestion
- Accepts **PDF**, **DOCX**, **PNG**, **JPG/JPEG** uploads.
- Extracts full text and embedded images via **PyMuPDF (`fitz`)** and **python-docx**.
- **MD5 deduplication**: Caches extracted vision JSON in `backend/layout_cache/` so previously analyzed diagrams are served immediately without duplicate API calls.
- **Automatic asset cleanup**: Extracted images stored in `temp_assets/` are automatically cleaned up when their chat session is deleted (unless referenced by another active session).

### Dense Vector RAG & Conversational Memory
- **FAISS + SentenceTransformers (`memory_engine.py`)**: Encodes document prose chunks (~500 chars with 100-char overlap) and conversation turns into 384-dimensional vectors using `all-MiniLM-L6-v2` and indexes them in `FAISS IndexFlatL2`.
- **Per-session persistence**: Chat histories and document metadata are saved as JSON files in `backend/chats/`.

### Voice I/O & Accessibility
- **Push-to-Talk (`Spacebar` or Orb click)**: Hold `Spacebar` anywhere outside text inputs (or click the **NeonVoiceOrb**) to record; releasing sends the audio to `/api/transcribe`. Pressing `Spacebar` immediately interrupts any active TTS playback.
- **Speech-to-Text**: Local `faster-whisper` (`tiny`, `int8`, CPU) transcribes voice questions.
- **Text-to-Speech**: `gTTS` streams MP3 spoken explanations to an inline `AudioPlayer` with `1x` / `1.25x` / `1.5x` playback speed controls.
- **Screen Reader & Earcons**: Assertive `aria-live` announcements (`AccessibilityContext.jsx`) and synthesized Web Audio API sound cues (`audioCues.js`) for mic open, processing, success, and error states.
- **Tactile Keyboard Shortcuts & Large Print**: Quick-action keys `[1]`–`[4]` on the welcome screen and an `A+ Font` (`XL Text`) toggle in the header.

### Frontend UI
- **React 19** + **Vite 8** + **TailwindCSS v4**
- **NeonVoiceOrb**: HTML5 Canvas 20-layer animated fluid ribbon ring reflecting `idle`, `recording`, `processing`, and `speaking` states.
- **Rich STEM Rendering**: `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex` (LaTeX math), `react-syntax-highlighter` (Prism code blocks), `lucide-react` icons, and `sonner` toast notifications.

---

## Project Structure

```text
Omni-Stem-Lite/
├── backend/
│   ├── main.py                     # FastAPI app, routes, CORS, Whisper & gTTS endpoints
│   ├── fast_model_engine.py        # GroqCloud Vision extraction + OMNI_STEM_SCHEMA
│   ├── reasoning_engine.py         # GroqCloud LLM spoken-language reasoning + context builder
│   ├── ingestion_engine.py         # PDF/DOCX/Image parsing, MD5 cache, & asset cleanup
│   ├── memory_engine.py            # FAISS IndexFlatL2 + all-MiniLM-L6-v2 vector RAG engine
│   ├── image_processor.py          # Standalone image upscaling/tiling utility
│   ├── pdf_processor.py            # Standalone 300-DPI PDF rendering utility
│   ├── chats/                      # Per-session JSON history (runtime, gitignored)
│   └── layout_cache/               # Vision JSON cache & FAISS index (runtime, gitignored)
├── frontend-react/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── chat/               # ChatHeader, ChatWorkspace, ChatComposer, MessageList,
│   │   │   │                       # AssistantMessage, UserMessage, WelcomeScreen,
│   │   │   │                       # MarkdownRenderer, TypingIndicator
│   │   │   ├── layout/             # AppShell, Sidebar
│   │   │   └── voice/              # NeonVoiceOrb, AudioPlayer
│   │   ├── contexts/               # AccessibilityContext, ChatContext, ThemeContext
│   │   ├── hooks/                  # usePushToTalk
│   │   ├── services/               # api.js (FastAPI REST client)
│   │   ├── utils/                  # audioCues.js (Web Audio earcons)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js              # Dev server on port 3000 + /api proxy
│   └── .oxlintrc.json
├── Sample_images/                  # Sample STEM diagrams for testing
├── docs/                           # Project documentation & reports
├── temp_assets/                    # Extracted session images (runtime, gitignored)
├── temp_uploads/                   # Transient upload staging (runtime, gitignored)
├── requirements.txt                # Python backend dependencies
├── .env.example                    # Environment variable template
└── .gitignore
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `GET` | `/api/sessions` | List all saved chat sessions |
| `GET` | `/api/sessions/{session_id}` | Get session messages and document summary |
| `DELETE` | `/api/sessions/{session_id}` | Delete a session and clean up unreferenced `temp_assets/` |
| `PATCH` | `/api/sessions/{session_id}/rename` | Rename a session |
| `POST` | `/api/ingest` | Upload & ingest a PDF, DOCX, or image into a session |
| `POST` | `/api/chat` | Send a query and receive a grounded spoken-style response |
| `POST` | `/api/transcribe` | Transcribe uploaded audio via `faster-whisper` |
| `POST` | `/api/tts` | Convert response text to an MP3 audio stream via `gTTS` |
| `POST` | `/api/analyze` | Legacy direct image analysis endpoint |

---

## Setup & Running

### Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- A **[GroqCloud API key](https://console.groq.com/keys)**

### 1. Clone & Configure Environment

```bash
git clone <repo-url>
cd Omni-Stem-Lite

# Copy template and add your GroqCloud API key
cp .env.example .env
# Edit .env -> GROQ_API_KEY=your_key_here
```

### 2. Start the Backend

```bash
# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate         # Windows
# source venv/bin/activate    # macOS/Linux

# Install Python dependencies
pip install -r requirements.txt

# Run FastAPI server on port 8000
uvicorn backend.main:app --reload --port 8000
```

> On startup, the backend automatically creates `backend/chats/`, `backend/layout_cache/`, `temp_assets/`, and `temp_uploads/` if they do not exist.

### 3. Start the Frontend

```bash
cd frontend-react
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | **Yes** | GroqCloud API key used by both vision extraction and reasoning |
| `COLAB_API_URL` | No (legacy) | Legacy Colab bridge URL; ignored by GroqCloud vision inference |

---

## Known Limitations

- **No token streaming**: `/api/chat` returns the complete response in a single JSON payload once Groq finishes.
- **Single active document per session**: Uploading a new document to an existing session replaces that session's previous document context.
- **Multi-image PDF rate-limit delay**: `ingestion_engine.py` pauses 60 seconds between uncached images in multi-image documents to respect Groq per-minute token limits.
- **CPU Whisper latency**: `faster-whisper` (`tiny`, `int8`) runs on CPU by default.

---

## License

For educational and research use. See third-party package licenses for individual dependencies.
