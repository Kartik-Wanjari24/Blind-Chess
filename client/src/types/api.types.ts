export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export interface HealthResponse extends ApiResponse {
  timestamp: string;
}
