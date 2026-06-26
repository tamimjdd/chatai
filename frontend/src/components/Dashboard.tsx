import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { conversationsApi, Conversation } from '../services/api';
import { Mic, Plus, Trash2, MessageSquare, LogOut } from 'lucide-react';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const response = await conversationsApi.list();
      setConversations(response.data);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const createConversation = async () => {
    setCreating(true);
    try {
      const response = await conversationsApi.create({
        title: `New Chat ${conversations.length + 1}`,
        persona_prompt: 'You are a helpful, friendly, and knowledgeable AI assistant. You speak naturally and conversationally.',
        voice_id: 'EN-NAT-FEMALE-1',
      });
      setConversations([response.data, ...conversations]);
      navigate(`/chat/${response.data.id}`);
    } catch (error) {
      console.error('Failed to create conversation:', error);
    } finally {
      setCreating(false);
    }
  };

  const deleteConversation = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await conversationsApi.delete(id);
      setConversations(conversations.filter((c) => c.id !== id));
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="glass border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center">
              <Mic className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h1 className="font-semibold">PersonaPlex</h1>
              <p className="text-xs text-gray-400">Live Talking AI</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400">Welcome, {user?.username}</span>
            <button
              onClick={logout}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold">Your Conversations</h2>
            <p className="text-gray-400 mt-1">Start a voice conversation with AI</p>
          </div>

          <button
            onClick={createConversation}
            disabled={creating}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:opacity-50 rounded-lg font-medium transition-colors"
          >
            <Plus size={20} />
            {creating ? 'Creating...' : 'New Conversation'}
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
        ) : conversations.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6">
              <MessageSquare className="w-10 h-10 text-gray-500" />
            </div>
            <h3 className="text-xl font-semibold text-gray-300 mb-2">No conversations yet</h3>
            <p className="text-gray-500 mb-6">Start your first voice conversation with AI</p>
            <button
              onClick={createConversation}
              disabled={creating}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary-500 hover:bg-primary-600 rounded-lg font-medium transition-colors"
            >
              <Plus size={20} />
              Start Talking
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {conversations.map((conversation) => (
              <div
                key={conversation.id}
                onClick={() => navigate(`/chat/${conversation.id}`)}
                className="glass rounded-xl p-5 cursor-pointer hover:bg-white/15 transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center">
                    <Mic className="w-5 h-5 text-primary-400" />
                  </div>
                  <button
                    onClick={(e) => deleteConversation(conversation.id, e)}
                    className="p-2 opacity-0 group-hover:opacity-100 hover:bg-red-500/20 rounded-lg transition-all"
                    title="Delete"
                  >
                    <Trash2 size={16} className="text-red-400" />
                  </button>
                </div>

                <h3 className="font-semibold text-lg mb-1 truncate">{conversation.title}</h3>
                <p className="text-sm text-gray-400 line-clamp-2 mb-3">
                  {conversation.persona_prompt}
                </p>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Voice: {conversation.voice_id}</span>
                  <span>{new Date(conversation.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
