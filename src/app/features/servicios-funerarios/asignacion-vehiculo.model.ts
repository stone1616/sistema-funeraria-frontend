export type EstadoVehiculo = 'DISPONIBLE' | 'EN_USO' | 'MANTENIMIENTO';

export interface AsignacionVehiculoListItem {
  idAsignacion: number;
  idServicio: number;
  idVehiculo: number;
  idPersonal: number | null;
  fechaHora: string | null;
  estado: string;
}

export interface AsignacionVehiculoRequest {
  idServicio: number;
  idVehiculo: number;
  idPersonal: number | null;
  fechaHora: string | null;
  estado: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
