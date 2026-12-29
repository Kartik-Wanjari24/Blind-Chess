import axios, { AxiosInstance, AxiosError, AxiosResponse } from 'axios';

const API_BASE_URL = (import.meta as { env: { VITE_API_BASE_URL?: string } }).env
  .VITE_API_BASE_URL || 'http://localhost:5000/api';

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    this.client.interceptors.response.use(
      (response: AxiosResponse) => response.data,
      (error: AxiosError) => {
        const errorMessage = error.response?.data || error.message || 'Unknown error occurred';
        return Promise.reject(errorMessage);
      }
    );
  }

  async get<T>(url: string): Promise<T> {
    return this.client.get<T>(url).then((res) => res as T);
  }

  async post<T>(url: string, data?: unknown): Promise<T> {
    return this.client.post<T>(url, data).then((res) => res as T);
  }

  async put<T>(url: string, data?: unknown): Promise<T> {
    return this.client.put<T>(url, data).then((res) => res as T);
  }

  async delete<T>(url: string): Promise<T> {
    return this.client.delete<T>(url).then((res) => res as T);
  }
}

export const apiService = new ApiService();
