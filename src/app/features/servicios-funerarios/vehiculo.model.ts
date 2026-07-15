export interface VehiculoListItem {
  idVehiculo: number;
  placa: string;
  marca: string | null;
  modelo: string | null;
  capacidad: number | null;
  estado: string;
}

export interface VehiculoRequest {
  placa: string;
  marca: string | null;
  modelo: string | null;
  capacidad: number | null;
  estado: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
