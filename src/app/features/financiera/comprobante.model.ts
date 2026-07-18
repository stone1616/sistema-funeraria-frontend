export type TipoComprobante = 'BOLETA' | 'FACTURA';
export type EstadoComprobante = 'EMITIDA' | 'ANULADA';

export interface ComprobanteListItem {
  idComprobante: number;
  idServicio: number;
  tipoComprobante: TipoComprobante;
  numeroComprobante: string | null;
  ruc: string | null;
  razonSocial: string | null;
  fechaEmision: string | null;
  subtotal: number | null;
  igv: number | null;
  total: number;
  estado: EstadoComprobante;
}

export interface ComprobanteRequest {
  idServicio: number;
  tipoComprobante: TipoComprobante;
  numeroComprobante: string | null;
  ruc: string | null;
  razonSocial: string | null;
  fechaEmision: string | null;
  subtotal: number;
  igv: number;
  total: number;
  estado: EstadoComprobante;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
