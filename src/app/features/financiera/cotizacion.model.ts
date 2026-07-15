export type EstadoCotizacion = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

export interface CotizacionListItem {
  idCotizacion: number;
  idServicio: number;
  montoEstimado: number;
  fechaCotizacion: string | null;
  estado: EstadoCotizacion;
}

export interface CotizacionRequest {
  idServicio: number;
  montoEstimado: number;
  fechaCotizacion: string | null;
  estado: EstadoCotizacion;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
