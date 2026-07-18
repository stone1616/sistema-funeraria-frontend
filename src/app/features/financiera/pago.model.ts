export type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'YAPE' | 'PLIN';

export interface PagoListItem {
  idPago: number;
  idComprobante: number;
  fechaPago: string | null;
  monto: number;
  metodoPago: MetodoPago;
  numeroRecibo: string | null;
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
