export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

// Helpers to get/set tokens
export const getAccessToken = () => localStorage.getItem('orbyte_access_token');
export const getRefreshToken = () => localStorage.getItem('orbyte_refresh_token');

export const setTokens = (accessToken: string, refreshToken: string) => {
  localStorage.setItem('orbyte_access_token', accessToken);
  localStorage.setItem('orbyte_refresh_token', refreshToken);
};

export const clearTokens = () => {
  localStorage.removeItem('orbyte_access_token');
  localStorage.removeItem('orbyte_refresh_token');
};

// Generic request wrapper
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return {} as T;
  }

  if (response.status === 401) {
    // Attempt token refresh or redirect to login
    clearTokens();
    window.dispatchEvent(new Event('auth-failed'));
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(errorBody || response.statusText);
  }

  return response.json() as Promise<T>;
}

// Authentication Interfaces & API
export interface UserInfo {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'USER' | 'CURATOR';
  department: string;
  lastActive?: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  email: string;
  role: string;
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<LoginResponse> {
    const data = await request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setTokens(data.accessToken, data.refreshToken);
    return data;
  },

  async getMe(): Promise<UserInfo> {
    return request<UserInfo>('/auth/me');
  },

  async logout(): Promise<void> {
    const token = getAccessToken();
    if (token) {
      try {
        await request<void>('/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (e) {
        console.error('Logout request failed on backend:', e);
      }
    }
    clearTokens();
  },

  // Agents
  async getAgents(): Promise<any[]> {
    return request<any[]>('/agents');
  },

  async createAgent(agent: { name: string; description: string; model: string; systemPrompt: string; active?: boolean }): Promise<any> {
    return request<any>('/agents', {
      method: 'POST',
      body: JSON.stringify(agent),
    });
  },

  async updateAgent(id: string, agent: { name: string; description: string; model: string; systemPrompt: string; active?: boolean }): Promise<any> {
    return request<any>(`/agents/${id}`, {
      method: 'PUT',
      body: JSON.stringify(agent),
    });
  },

  async deleteAgent(id: string): Promise<void> {
    return request<void>(`/agents/${id}`, {
      method: 'DELETE',
    });
  },

  // Connectors
  async getConnectors(): Promise<any[]> {
    return request<any[]>('/connectors');
  },

  async createConnector(connector: { name: string; type: string; config?: string }): Promise<any> {
    return request<any>('/connectors', {
      method: 'POST',
      body: JSON.stringify(connector),
    });
  },

  async updateConnector(id: string, connector: { name: string; type: string; config?: string; active?: boolean; status?: string; docsIndexed?: number }): Promise<any> {
    return request<any>(`/connectors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(connector),
    });
  },

  async deleteConnector(id: string): Promise<void> {
    return request<void>(`/connectors/${id}`, {
      method: 'DELETE',
    });
  },

  // Documents
  async getDocuments(): Promise<any[]> {
    return request<any[]>('/documents');
  },

  async uploadDocument(file: File, userRoles: string[], connectorId?: string): Promise<{ jobId: string; status: string }> {
    const formData = new FormData();
    formData.append('file', file);
    if (userRoles && userRoles.length > 0) {
      userRoles.forEach(role => formData.append('userRoles', role));
    }
    if (connectorId) {
      formData.append('connectorId', connectorId);
    }

    return request<{ jobId: string; status: string }>('/documents/upload', {
      method: 'POST',
      body: formData,
    });
  },

  async getUploadStatus(jobId: string): Promise<{ jobId: string; status: string }> {
    return request<{ jobId: string; status: string }>(`/documents/status/${jobId}`);
  },

  async deleteDocument(id: string): Promise<void> {
    return request<void>(`/documents/${id}`, {
      method: 'DELETE',
    });
  },

  // Chat
  async getChatSessions(): Promise<any[]> {
    return request<any[]>('/chats');
  },

  async createChatSession(userId: string, agentId?: string, title?: string): Promise<any> {
    return request<any>('/chats', {
      method: 'POST',
      body: JSON.stringify({ userId, agentId, message: title || 'Nouvelle conversation' }),
    });
  },

  async getChatMessages(sessionId: string): Promise<any[]> {
    return request<any[]>(`/chats/${sessionId}/messages`);
  },

  async queryChat(sessionId: string, userId: string, message: string, agentId?: string): Promise<any> {
    return request<any>('/chats/query', {
      method: 'POST',
      body: JSON.stringify({ sessionId, userId, message, agentId }),
    });
  },

  async deleteChatSession(sessionId: string): Promise<void> {
    return request<void>(`/chats/${sessionId}`, {
      method: 'DELETE',
    });
  },

  // Global Cognitive Search
  async search(query: string, sources?: string[]): Promise<any[]> {
    let url = `/search?q=${encodeURIComponent(query)}`;
    if (sources && sources.length > 0) {
      url += `&sources=${sources.map(s => encodeURIComponent(s)).join(',')}`;
    }
    return request<any[]>(url);
  },

  // Admin / Audits / Stats
  async getStats(): Promise<any> {
    return request<any>('/admin/stats');
  },

  async getAuditLogs(): Promise<any[]> {
    return request<any[]>('/audit');
  },
};
