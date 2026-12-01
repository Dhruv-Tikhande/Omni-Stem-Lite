import UserMessage from './UserMessage';
import AssistantMessage from './AssistantMessage';
import TypingIndicator from './TypingIndicator';

export default function MessageList({ messages, isLoading }) {
  return (
    <div className="w-full flex flex-col gap-2 py-2">
      {messages.map((msg, idx) => (
        <div
          key={idx}
          className="w-full animate-fade-in"
          style={{ animationDelay: `${Math.min(idx * 0.03, 0.3)}s` }}
        >
          {msg.role === 'user' ? (
            <UserMessage content={msg.content} index={idx} />
          ) : (
            <AssistantMessage
              content={msg.content}
              latency={msg.latency}
              isError={msg.isError}
              isLatest={idx === messages.length - 1}
              autoPlayAudio={msg.autoPlayAudio}
            />
          )}
        </div>
      ))}
      {isLoading && <TypingIndicator />}
    </div>
  );
}
