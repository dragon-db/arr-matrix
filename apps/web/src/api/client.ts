/**
 * API Client
 * Centralized HTTP client for backend communication
 */

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';

class ApiClient {
  private client: AxiosInstance;
  private credentials: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: '',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth header
    this.client.interceptors.request.use((config) => {
      if (this.credentials) {
        config.headers.Authorization = `Basic ${this.credentials}`;
      }
      return config;
    });

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        // Handle 401 - redirect to login
        if (error.response?.status === 401) {
          // Clear credentials and let the app handle redirect
          this.clearCredentials();
          sessionStorage.removeItem('arr-matrix-auth');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  /** Set auth credentials (base64 encoded) */
  setCredentials(credentials: string) {
    this.credentials = credentials;
  }

  /** Clear auth credentials */
  clearCredentials() {
    this.credentials = null;
  }

  /** Check if credentials are set */
  hasCredentials(): boolean {
    return this.credentials !== null;
  }

  /** Make GET request */
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  /** Make POST request */
  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  /** Make PUT request */
  async put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  /** Make DELETE request */
  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }
}

export const apiClient = new ApiClient();

