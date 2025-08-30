import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { User, Note, NoteList, LoginForm, RegisterForm, AuthResponse } from '../types/index.ts';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // 요청 인터셉터 - 토큰 추가
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        console.log('🔑 Request Interceptor - Token:', token ? 'Present' : 'Missing');
        console.log('🔑 Request URL:', config.url);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
          console.log('🔑 Authorization header set');
        } else {
          console.log('⚠️ No token found in localStorage');
        }
        return config;
      },
      (error) => {
        console.error('❌ Request Interceptor Error:', error);
        return Promise.reject(error);
      }
    );

    // 응답 인터셉터 - 토큰 갱신
    this.api.interceptors.response.use(
      (response) => {
        console.log('✅ Response Interceptor - Success:', response.config.url);
        return response;
      },
      async (error) => {
        console.log('❌ Response Interceptor - Error:', error.response?.status, error.config?.url);
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
          console.log('🔄 Attempting token refresh...');
          originalRequest._retry = true;
          try {
            const refreshToken = localStorage.getItem('refresh_token');
            if (refreshToken) {
              const response = await this.refreshToken(refreshToken);
              localStorage.setItem('access_token', response.access_token);
              localStorage.setItem('refresh_token', response.refresh_token);
              originalRequest.headers.Authorization = `Bearer ${response.access_token}`;
              console.log('✅ Token refreshed successfully');
              return this.api(originalRequest);
            }
          } catch (refreshError) {
            console.log('❌ Token refresh failed, redirecting to login');
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth Service API
  async login(credentials: LoginForm): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.api.post('/api/auth/login', credentials);
    return response.data;
  }

  async register(userData: RegisterForm): Promise<User> {
    const response: AxiosResponse<User> = await this.api.post('/api/auth/register', userData);
    return response.data;
  }

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.api.post('/api/auth/refresh', {
      refresh_token: refreshToken,
    });
    return response.data;
  }

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (refreshToken) {
      await this.api.post('/api/auth/logout', { refresh_token: refreshToken });
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }

  async getCurrentUser(): Promise<User> {
    const response: AxiosResponse<User> = await this.api.get('/api/auth/me');
    return response.data;
  }

  // User Service API
  async createUser(userData: { username: string; email: string; full_name?: string }): Promise<User> {
    const response: AxiosResponse<User> = await this.api.post('/api/users/', userData);
    return response.data;
  }

  async getUsers(page: number = 1, limit: number = 10, search?: string): Promise<{ users: User[]; total: number }> {
    const params = new URLSearchParams({
      skip: ((page - 1) * limit).toString(),
      limit: limit.toString(),
    });
    if (search) {
      params.append('search', search);
    }
    
    const response: AxiosResponse<{ users: User[]; total: number; page: number; size: number }> = 
      await this.api.get(`/api/users/?${params.toString()}`);
    return {
      users: response.data.users,
      total: response.data.total,
    };
  }

  async getUser(userId: number): Promise<User> {
    const response: AxiosResponse<User> = await this.api.get(`/api/users/${userId}`);
    return response.data;
  }

  async updateProfile(userData: Partial<User>): Promise<User> {
    const response: AxiosResponse<User> = await this.api.put('/api/users/me/profile', userData);
    return response.data;
  }

  // Note Service API
  async getNotes(page: number = 1, limit: number = 10, search?: string, isArchived?: boolean): Promise<NoteList> {
    const params = new URLSearchParams({
      skip: ((page - 1) * limit).toString(),
      limit: limit.toString(),
    });
    if (search) {
      params.append('search', search);
    }
    if (isArchived !== undefined) {
      params.append('is_archived', isArchived.toString());
    }
    
    console.log('📝 getNotes 호출:', `/api/notes/?${params.toString()}`);
    const response: AxiosResponse<NoteList> = await this.api.get(`/api/notes/?${params.toString()}`);
    console.log('📝 getNotes 응답:', response.data);
    return response.data;
  }

  async getPublicNotes(page: number = 1, limit: number = 10, search?: string): Promise<NoteList> {
    const params = new URLSearchParams({
      skip: ((page - 1) * limit).toString(),
      limit: limit.toString(),
    });
    if (search) {
      params.append('search', search);
    }
    
    const response: AxiosResponse<NoteList> = await this.api.get(`/api/notes/public?${params.toString()}`);
    return response.data;
  }

  async getNote(noteId: number): Promise<Note> {
    const response: AxiosResponse<Note> = await this.api.get(`/api/notes/${noteId}`);
    return response.data;
  }

  async createNote(noteData: { title: string; content: string; is_public?: boolean }): Promise<Note> {
    console.log('📝 createNote 호출:', noteData);
    const response: AxiosResponse<Note> = await this.api.post('/api/notes/', noteData);
    console.log('📝 createNote 응답:', response.data);
    return response.data;
  }

  async updateNote(noteId: number, noteData: { title?: string; content?: string; is_public?: boolean }): Promise<Note> {
    const response: AxiosResponse<Note> = await this.api.put(`/api/notes/${noteId}`, noteData);
    return response.data;
  }

  async deleteNote(noteId: number): Promise<void> {
    await this.api.delete(`/api/notes/${noteId}`);
  }

  async archiveNote(noteId: number): Promise<Note> {
    const response: AxiosResponse<Note> = await this.api.post(`/api/notes/${noteId}/archive`);
    return response.data;
  }

  async unarchiveNote(noteId: number): Promise<Note> {
    const response: AxiosResponse<Note> = await this.api.post(`/api/notes/${noteId}/unarchive`);
    return response.data;
  }

  async shareNote(noteId: number): Promise<{ share_url: string }> {
    const response: AxiosResponse<{ share_url: string }> = await this.api.post(`/api/notes/${noteId}/share`);
    return response.data;
  }

  async getSharedNote(shareToken: string): Promise<Note> {
    const response: AxiosResponse<Note> = await this.api.get(`/api/notes/shared/${shareToken}`);
    return response.data;
  }
}

export const apiService = new ApiService();
export default apiService;
