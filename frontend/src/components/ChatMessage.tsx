import { useRef, useEffect } from 'react';
import { Message } from '../services/api';
import { Mic, User } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const isUser = message.role === 'user';

  useEffect(() => {
    if (message.audio_url && audioRef.current) {
      audioRef.current.play().catch(() => {});
    }
  }, [message.audio_url]);

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0">
          <Mic className="w-5 h-5 text-primary-400" />
        </div>
      )}

      <div
        className={`max-w-[70%] rounded-2xl p-4 ${
          isUser
            ? 'bg-primary-500 text-white'
            : 'glass text-gray-100'
        }`}
      >
        {message.content && (
          <p className="text-sm leading-relaxed">{message.content}</p>
        )}

        {message.audio_url && (
          <div className="mt-3">
            <audio ref={audioRef} controls className="w-full h-10" preload="auto">
              <source src={message.audio_url} type="audio/wav" />
            </audio>
          </div>
        )}

        {!message.content && !message.audio_url && (
          <div className="flex items-center gap-2 text-gray-400">
            <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" />
            <span className="text-sm">Voice message</span>
          </div>
        )}

        <p className="text-xs text-gray-400 mt-2">
          {new Date(message.created_at).toLocaleTimeString()}
        </p>
      </div>

      {isUser && (
        <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
          <User className="w-5 h-5 text-gray-400" />
        </div>
      )}
    </div>
  );
}
