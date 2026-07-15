export interface DifuntoListItem {
  idDifunto: number;
  nombres: string;
  apellidos: string;
  dni: string | null;
  fechaNacimiento: string | null;
  fechaDefuncion: string;
  causaDefuncion: string | null;
  idCliente: number;
  estado: boolean;
  fechaCreacion: string;
}

export interface DifuntoResponse extends DifuntoListItem {
  fechaNacimiento: string | null;
  lugarDefuncion: string | null;
  causaDefuncion: string | null;
  fechaCreacion: string;
  fechaModificacion: string | null;
  fechaEliminacion: string | null;
  idUsuarioCreacion: number;
  idUsuarioModificacion: number | null;
  idUsuarioEliminacion: number | null;
}

export interface DifuntoRequest {
  nombres: string;
  apellidos: string;
  dni: string | null;
  fechaNacimiento: string | null;
  fechaDefuncion: string;
  lugarDefuncion: string | null;
  causaDefuncion: string | null;
  idCliente: number;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
