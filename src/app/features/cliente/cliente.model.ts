export interface ClienteListItem {
  idCliente: number;
  nombres: string;
  apellidos: string;
  dni: string;
  telefono: string | null;
  fechaCreacion: string;
  estado: boolean;
}

export interface ClienteRequest {
  nombres: string;
  apellidos: string;
  dni: string;
  telefono: string | null;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
