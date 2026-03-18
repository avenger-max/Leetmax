// API Client Module
const API_BASE = '/api';

const api = {
  token: localStorage.getItem('leetmax_token'),

  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('leetmax_token', token);
    else localStorage.removeItem('leetmax_token');
  },

  getHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    return headers;
  },

  async request(method, path, body = null) {
    const options = { method, headers: this.getHeaders() };
    if (body && method !== 'GET') options.body = JSON.stringify(body);

    try {
      const res = await fetch(`${API_BASE}${path}`, options);
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          this.setToken(null);
          window.dispatchEvent(new Event('auth:expired'));
        }
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      return data;
    } catch (err) {
      if (err.message.includes('Failed to fetch')) {
        throw new Error('Server is not reachable. Please check your connection.');
      }
      throw err;
    }
  },

  get(path) { return this.request('GET', path); },
  post(path, body) { return this.request('POST', path, body); },
  put(path, body) { return this.request('PUT', path, body); },
  delete(path) { return this.request('DELETE', path); },

  isAuthenticated() { return !!this.token; }
};
