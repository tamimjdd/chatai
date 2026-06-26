import { useState, useEffect } from 'react';
import { voicesApi, Voice } from '../services/api';

interface VoiceSelectorProps {
  selectedVoice: string;
  onSelect: (voiceId: string) => void;
}

export default function VoiceSelector({ selectedVoice, onSelect }: VoiceSelectorProps) {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadVoices();
  }, []);

  const loadVoices = async () => {
    try {
      const response = await voicesApi.list();
      setVoices(response.data);
    } catch (error) {
      console.error('Failed to load voices:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-gray-400">Loading voices...</div>;
  }

  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Voice
      </label>
      <div className="grid grid-cols-2 gap-3">
        {voices.map((voice) => (
          <button
            key={voice.id}
            onClick={() => onSelect(voice.id)}
            className={`p-3 rounded-lg text-left transition-all ${
              selectedVoice === voice.id
                ? 'bg-primary-500 border-2 border-primary-400'
                : 'bg-white/5 border-2 border-transparent hover:bg-white/10'
            }`}
          >
            <p className="font-medium text-sm">{voice.name}</p>
            <p className="text-xs text-gray-400 mt-1">
              {voice.category} • {voice.gender}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
