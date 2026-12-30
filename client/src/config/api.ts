/**
 * API Configuration
 * Centralizes API base URL with validation
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

if (!API_BASE_URL) {
  throw new Error(
    'VITE_API_BASE_URL is not defined. Please create a .env file in the client directory with VITE_API_BASE_URL=http://localhost:5000/api'
  );
}

export { API_BASE_URL };
