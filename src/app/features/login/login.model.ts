export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  email: string;
  rol: string;
  nombres: string;
  apellidos: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
