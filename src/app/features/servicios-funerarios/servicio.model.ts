export type EstadoServicio = 'EN_VELACION' | 'CREMACION_PROGRAMADA' | 'INHUMADO';

export interface ServicioListItem {
  idServicio: number;
  idCliente: number;
  idDifunto: number;
  tipoServicio: string;
  fechaServicio: string;
  estado: EstadoServicio;
  costoTotal: number | null;
}

export interface ServicioResponse extends ServicioListItem {
  parentescoCliente: string | null;
  descripcion: string | null;
  fechaCreacion: string;
  fechaModificacion: string | null;
  fechaEliminacion: string | null;
  idUsuarioCreacion: number;
  idUsuarioModificacion: number | null;
  idUsuarioEliminacion: number | null;
}

export interface ServicioRequest {
  idDifunto: number;
  parentescoCliente: string | null;
  tipoServicio: string;
  fechaServicio: string;
  estado: EstadoServicio;
  descripcion: string | null;
  costoTotal: number | null;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
