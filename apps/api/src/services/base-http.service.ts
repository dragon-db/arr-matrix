/**
 * Base HTTP service for making API calls
 * Used by all ARR service integrations
 */

import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';

/** Base configuration for HTTP service */
export interface HttpServiceConfig {
  baseUrl: string;
  apiKey: string;
  timeout?: number;
}

/** Custom error for HTTP requests */
export class HttpServiceError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: unknown
  ) {
    super(message);
    this.name = 'HttpServiceError';
  }
}

/** Base HTTP service class */
export class BaseHttpService {
  protected client: AxiosInstance;
  protected serviceName: string;

  constructor(config: HttpServiceConfig, serviceName: string) {
    this.serviceName = serviceName;
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': config.apiKey,
      },
    });

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        const message = this.formatErrorMessage(error);
        throw new HttpServiceError(
          message,
          error.response?.status,
          error.response?.data
        );
      }
    );
  }

  /** Format error message from Axios error */
  private formatErrorMessage(error: AxiosError): string {
    if (error.response) {
      const data = error.response.data as Record<string, unknown>;
      const serverMessage = data?.message || data?.error || error.message;
      return `${this.serviceName} API error (${error.response.status}): ${serverMessage}`;
    }
    if (error.code === 'ECONNREFUSED') {
      return `${this.serviceName} connection refused - is the service running?`;
    }
    if (error.code === 'ETIMEDOUT') {
      return `${this.serviceName} request timed out`;
    }
    return `${this.serviceName} request failed: ${error.message}`;
  }

  /** Make GET request */
  protected async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  /** Make POST request */
  protected async post<T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  /** Make PUT request */
  protected async put<T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  /** Make DELETE request */
  protected async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }
}

