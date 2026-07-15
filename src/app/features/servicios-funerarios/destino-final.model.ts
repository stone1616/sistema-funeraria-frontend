export type TipoDestino = 'INHUMACION' | 'CREMACION';

export interface DestinoFinalListItem {
  idDestino: number;
  idServicio: number;
  tipo: TipoDestino;
  cementerioCrematorio: string | null;
  fechaDestino: string | null;
  estado: string;
}

export interface DestinoFinalRequest {
  idServicio: number;
  tipo: TipoDestino;
  cementerioCrematorio: string | null;
  panteonLoteNicho: string | null;
  numeroUrna: string | null;
  fechaDestino: string | null;
  estado: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
