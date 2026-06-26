import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { conversationsApi, Conversation, Message } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import ChatMessage from './ChatMessage';
import VoiceSelector from './VoiceSelector';
import { ArrowLeft, Mic, MicOff, Settings, Send, Loader2 } from 'lucide-react';

export default function Chat() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [personaPrompt, setPersonaPrompt] = useState('');
  const [selectedVoice, setSelectedVoice] = useState('EN-NAT-FEMALE-1');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const { isRecording, audioLevel, startRecording, stopRecording } = useAudioRecorder({
    sampleRate: 24000,
    channels: 1,
  });

  const { isConnected, sendMessage } = useWebSocket({
    clientId: `${user?.id}-${conversationId}`,
    onMessage: (message) => {
      if (message.type === 'response') {
        const audioData = message.audio_data as string;
        const text = message.text as string;

        const audioBlob = new Blob(
          [Uint8Array.from(atob(audioData), (c) => c.charCodeAt(0))],
          { type: 'audio/wav' }
        );
        const audioUrl = URL.createObjectURL(audioBlob);

        const newMessage: Message = {
          id: Date.now(),
          role: 'assistant',
          content: text,
          audio_url: audioUrl,
          audio_duration: null,
          created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, newMessage]);
        setProcessing(false);
      } else if (message.type === 'processing') {
        setProcessing(true);
      } else if (message.type === 'error') {
        console.error('WebSocket error:', message.message);
        setProcessing(false);
      }
    },
  });

  useEffect(() => {
    loadConversation();
  }, [conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (conversation) {
      setPersonaPrompt(conversation.persona_prompt);
      setSelectedVoice(conversation.voice_id);
    }
  }, [conversation]);

  const loadConversation = async () => {
    try {
      const response = await conversationsApi.get(Number(conversationId));
      setConversation(response.data);
      setMessages(response.data.messages || []);
    } catch (error) {
      console.error('Failed to load conversation:', error);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleStartRecording = async () => {
    audioChunksRef.current = [];
    await startRecording((chunk) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        sendMessage({
          type: 'audio_chunk',
          audio_data: base64,
        });
      };
      reader.readAsDataURL(chunk);
    });
  };

  const handleStopRecording = async () => {
    stopRecording();

    if (audioChunksRef.current.length > 0) {
      const userMessage: Message = {
        id: Date.now(),
        role: 'user',
        content: null,
        audio_url: null,
        audio_duration: null,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);
    }

    sendMessage({ type: 'end_speech' });
  };

  const handleUpdateSettings = () => {
    sendMessage({
      type: 'configure',
      persona_prompt: personaPrompt,
      voice_id: selectedVoice,
    });
    setShowSettings(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="font-semibold">{conversation?.title}</h1>
              <p className="text-xs text-gray-400">
                {isConnected ? 'Connected' : 'Disconnected'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      {showSettings && (
        <div className="glass border-b border-white/10">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <h3 className="font-semibold mb-4">Voice Settings</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Persona Prompt
              </label>
              <textarea
                value={personaPrompt}
                onChange={(e) => setPersonaPrompt(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-white placeholder-gray-500 h-24 resize-none"
                placeholder="Describe the AI's persona and behavior..."
              />
            </div>

            <VoiceSelector
              selectedVoice={selectedVoice}
              onSelect={setSelectedVoice}
            />

            <button
              onClick={handleUpdateSettings}
              className="mt-4 px-4 py-2 bg-primary-500 hover:bg-primary-600 rounded-lg font-medium transition-colors"
            >
              Apply Settings
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-6">
          {messages.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-24 h-24 rounded-full bg-primary-500/20 flex items-center justify-center mx-auto mb-6">
                <Mic className="w-12 h-12 text-primary-400" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Start Talking</h2>
              <p className="text-gray-400">
                Click the microphone button below to start a voice conversation
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}
              {processing && (
                <div className="flex items-center gap-3 text-gray-400">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Processing your speech...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </main>

      <footer className="glass border-t border-white/10">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-center">
            <button
              onMouseDown={handleStartRecording}
              onMouseUp={handleStopRecording}
              onMouseLeave={handleStopRecording}
              onTouchStart={handleStartRecording}
              onTouchEnd={handleStopRecording}
              disabled={!isConnected}
              className={`
                relative w-20 h-20 rounded-full flex items-center justify-center transition-all
                ${isRecording
                  ? 'bg-red-500 hover:bg-red-600 scale-110'
                  : 'bg-primary-500 hover:bg-primary-600'
                }
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              {isRecording && (
                <div
                  className="absolute inset-0 rounded-full bg-red-500/50 animate-ping"
                  style={{ transform: `scale(${1 + audioLevel * 0.5})` }}
                />
              )}
              {isRecording ? (
                <MicOff className="w-8 h-8 relative z-10" />
              ) : (
                <Mic className="w-8 h-8 relative z-10" />
              )}
            </button>
          </div>

          <p className="text-center text-sm text-gray-400 mt-4">
            {isRecording
              ? 'Recording... Release to stop'
              : isConnecting
              ? 'Connecting...'
              : 'Hold to talk'}
          </p>
        </div>
      </footer>
    </div>
  );
}
