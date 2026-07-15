export type EstadoVelacion = 'RESERVADA' | 'EN_CURSO' | 'FINALIZADA';

export interface ReservaSalaListItem {
  idReserva: number;
  idServicio: number;
  idSala: number;
  fechaInicio: string | null;
  fechaFin: string | null;
  estado: EstadoVelacion;
}

export interface ReservaSalaRequest {
  idServicio: number;
  idSala: number;
  fechaInicio: string;
  fechaFin: string | null;
  estado: EstadoVelacion;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
