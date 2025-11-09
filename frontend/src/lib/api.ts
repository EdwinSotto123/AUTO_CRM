/**
 * API Client for VoiceFlow CRM Backend
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    this.token = localStorage.getItem('auth_token');
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        error: 'Request failed',
        message: response.statusText,
      }));
      throw new Error(error.message || error.error || 'Request failed');
    }

    return response.json();
  }

  // Dashboard
  async getDashboard() {
    return this.request('/api/dashboard');
  }

  async refreshDashboard() {
    return this.request('/api/dashboard/refresh');
  }

  // Contacts
  async getContacts(params?: { limit?: number; offset?: number; search?: string }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/api/contacts${query ? `?${query}` : ''}`);
  }

  async getContact(id: string) {
    return this.request(`/api/contacts/${id}`);
  }

  async createContact(data: any) {
    return this.request('/api/contacts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateContact(id: string, data: any) {
    return this.request(`/api/contacts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteContact(id: string) {
    return this.request(`/api/contacts/${id}`, {
      method: 'DELETE',
    });
  }

  // Deals
  async getDeals(params?: { stage?: string; limit?: number }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/api/deals${query ? `?${query}` : ''}`);
  }

  async getDeal(id: string) {
    return this.request(`/api/deals/${id}`);
  }

  async createDeal(data: any) {
    return this.request('/api/deals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateDeal(id: string, data: any) {
    return this.request(`/api/deals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteDeal(id: string) {
    return this.request(`/api/deals/${id}`, {
      method: 'DELETE',
    });
  }

  async getDealsByStage() {
    return this.request('/api/deals/by-stage/summary');
  }

  // Tasks
  async getTasks(params?: { status?: string; limit?: number }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/api/tasks${query ? `?${query}` : ''}`);
  }

  async createTask(data: any) {
    return this.request('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTask(id: string, data: any) {
    return this.request(`/api/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteTask(id: string) {
    return this.request(`/api/tasks/${id}`, {
      method: 'DELETE',
    });
  }

  // Interactions
  async getInteractions(params?: {
    limit?: number;
    contactId?: string;
    dealId?: string;
    source?: string;
  }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/api/interactions${query ? `?${query}` : ''}`);
  }

  async getInteraction(id: string) {
    return this.request(`/api/interactions/${id}`);
  }

  async createInteraction(data: any) {
    return this.request('/api/interactions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateInteraction(id: string, data: any) {
    return this.request(`/api/interactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteInteraction(id: string) {
    return this.request(`/api/interactions/${id}`, {
      method: 'DELETE',
    });
  }

  // Command Center
  async processCommand(command: string) {
    return this.request('/api/command', {
      method: 'POST',
      body: JSON.stringify({ command }),
    });
  }

  async processVoiceCommand(audioFile: File) {
    const formData = new FormData();
    formData.append('audio', audioFile);

    return fetch(`${this.baseUrl}/api/command/voice`, {
      method: 'POST',
      headers: {
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
      },
      body: formData,
    }).then((res) => res.json());
  }

  // Search
  async search(query: string) {
    return this.request(`/api/search?q=${encodeURIComponent(query)}`);
  }

  async intelligentSearch(query: string) {
    return this.request('/api/search', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  }

  // Channels
  async getChannels() {
    return this.request('/api/channels');
  }

  async connectGmail(code: string) {
    return this.request('/api/channels/gmail/connect', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  }

  async disconnectGmail() {
    return this.request('/api/channels/gmail/disconnect', {
      method: 'POST',
    });
  }

  async connectWhatsApp(phoneNumber: string, apiKey: string) {
    return this.request('/api/channels/whatsapp/connect', {
      method: 'POST',
      body: JSON.stringify({ phone_number: phoneNumber, api_key: apiKey }),
    });
  }

  async connectMeet(code: string) {
    return this.request('/api/channels/meet/connect', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  }

  // Analytics
  async getAdvancedMetrics() {
    return this.request('/api/analytics/advanced');
  }

  async getAnomalies() {
    return this.request('/api/analytics/anomalies');
  }

  async refreshAnalytics() {
    return this.request('/api/analytics/refresh', {
      method: 'POST',
    });
  }
}

export const api = new ApiClient(API_URL);
export default api;
