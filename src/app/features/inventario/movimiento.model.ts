export type TipoMovimiento = 'ENTRADA' | 'SALIDA';

export interface MovimientoListItem {
  idMovimiento: number;
  idProducto: number;
  tipoMovimiento: TipoMovimiento;
  cantidad: number;
  fecha: string | null;
  idServicio: number | null;
  idPersonal: number | null;
  proveedor: string | null;
}

export interface MovimientoRequest {
  idProducto: number;
  tipoMovimiento: TipoMovimiento;
  cantidad: number;
  fecha: string | null;
  idServicio: number | null;
  idPersonal: number | null;
  proveedor: string | null;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
