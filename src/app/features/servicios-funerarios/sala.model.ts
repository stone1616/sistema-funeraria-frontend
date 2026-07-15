export interface SalaListItem {
  idSala: number;
  nombreSala: string;
  capacidad: number;
  ubicacion: string | null;
  estado: string;
}

export interface SalaRequest {
  nombreSala: string;
  capacidad: number;
  ubicacion: string | null;
  estado: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
