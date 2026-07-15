export type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA';

export interface PagoListItem {
  idPago: number;
  idComprobante: number;
  fechaPago: string | null;
  monto: number;
  metodoPago: MetodoPago;
}

export interface PagoRequest {
  idComprobante: number;
  fechaPago: string | null;
  monto: number;
  metodoPago: MetodoPago;
  estadoPago: string | null;
  numeroRecibo: string | null;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
