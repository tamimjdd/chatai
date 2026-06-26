import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export interface User {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
}

export interface Conversation {
  id: number;
  title: string;
  persona_prompt: string;
  voice_id: string;
  created_at: string;
  updated_at: string | null;
  messages?: Message[];
}

export interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string | null;
  audio_url: string | null;
  audio_duration: number | null;
  created_at: string;
}

export interface Voice {
  id: string;
  name: string;
  category: string;
  gender: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post<AuthResponse>('/api/auth/register', data),
  login: (data: { username: string; password: string }) =>
    api.post<AuthResponse>('/api/auth/login', data),
  getMe: () => api.get<User>('/api/auth/me'),
};

export const conversationsApi = {
  list: () => api.get<Conversation[]>('/api/conversations'),
  get: (id: number) => api.get<Conversation>(`/api/conversations/${id}`),
  create: (data: { title?: string; persona_prompt?: string; voice_id?: string }) =>
    api.post<Conversation>('/api/conversations', data),
  delete: (id: number) => api.delete(`/api/conversations/${id}`),
};

export const voicesApi = {
  list: () => api.get<Voice[]>('/api/voices'),
};

export const healthApi = {
  check: () => api.get('/api/health'),
};

export default api;
