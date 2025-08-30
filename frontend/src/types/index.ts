export interface User {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  bio?: string;
  avatar_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Note {
  id: number;
  title: string;
  content?: string;
  user_id: number;
  is_public: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at?: string;
}

export interface NoteList {
  notes: Note[];
  total: number;
  page: number;
  size: number;
}

export interface LoginForm {
  email: string;
  password: string;
}

export interface RegisterForm {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}
