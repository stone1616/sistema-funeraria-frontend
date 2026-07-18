import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';

/**
 * Datos de la empresa que emite los comprobantes.
 * Edita estos valores con los datos reales de la funeraria.
 */
export const EMPRESA = {
  nombre: 'Blanca Flor S.A.C.',
  ruc: '20123456789',
  direccion: 'Av. Los Cipreses 123, Lima - Perú',
  telefono: '(01) 555-1234',
  correo: 'contacto@blancaflor.com',
  lema: 'Acompañamos cada despedida con respeto, orden y dedicación.',
};

export interface ComprobantePdfData {
  tipoComprobante: 'BOLETA' | 'FACTURA';
  numeroComprobante: string | null;
  idComprobante: number;
  fechaEmision: string | null;
  estado: 'EMITIDA' | 'ANULADA';
  clienteNombre: string;
  clienteDni: string | null;
  clienteTelefono: string | null;
  ruc: string | null;
  razonSocial: string | null;
  difuntoNombre: string;
  subtotal: number;
  igv: number;
  total: number;
}

export interface ReciboPdfData {
  numeroRecibo: string | null;
  idPago: number;
  fechaPago: string | null;
  clienteNombre: string;
  comprobanteNumero: string;
  difuntoNombre: string;
  monto: number;
  metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'YAPE' | 'PLIN';
  totalComprobante: number;
  saldoRestante: number;
}

export interface ReporteDeudor {
  cliente: string;
  comprobante: string;
  total: number;
  pagado: number;
  saldo: number;
}

export interface ReportePdfData {
  periodo: string;
  facturado: number;
  cobrado: number;
  porCobrar: number;
  numComprobantes: number;
  presupuestosPendientes: number;
  deudores: ReporteDeudor[];
}

@Injectable({ providedIn: 'root' })
export class PdfService {
  private readonly gold = { r: 195, g: 164, b: 103 };
  private readonly ink = { r: 26, g: 31, b: 43 };
  private readonly ash = { r: 110, g: 116, b: 128 };
  private readonly line = { r: 214, g: 210, b: 200 };

  // ==================== Comprobante ====================
  descargarComprobante(data: ComprobantePdfData): void {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const M = 18; // margen
    const W = doc.internal.pageSize.getWidth();

    let y = this.encabezadoEmpresa(doc, M, W);

    // Caja del tipo de comprobante (estilo recuadro derecho)
    const boxW = 62;
    const boxX = W - M - boxW;
    const boxY = 20;
    doc.setDrawColor(this.line.r, this.line.g, this.line.b);
    doc.setLineWidth(0.4);
    doc.roundedRect(boxX, boxY, boxW, 26, 2, 2);
    doc.setFontSize(8.5);
    doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
    doc.text(`RUC ${EMPRESA.ruc}`, boxX + boxW / 2, boxY + 6, { align: 'center' });
    doc.setFontSize(11);
    doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    doc.setFont('helvetica', 'bold');
    doc.text(data.tipoComprobante === 'FACTURA' ? 'FACTURA' : 'BOLETA DE VENTA', boxX + boxW / 2, boxY + 13, {
      align: 'center',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const numero = data.numeroComprobante || `N.º ${String(data.idComprobante).padStart(6, '0')}`;
    doc.text(numero, boxX + boxW / 2, boxY + 20, { align: 'center' });

    y = Math.max(y, boxY + 26) + 10;

    // Sello de ANULADA
    if (data.estado === 'ANULADA') {
      doc.setTextColor(198, 90, 90);
      doc.setFontSize(40);
      doc.setFont('helvetica', 'bold');
      doc.text('ANULADA', W / 2, 150, { align: 'center', angle: 18 });
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    }

    // Datos del cliente
    y = this.tituloSeccion(doc, 'DATOS DEL CLIENTE', M, y, W);
    y = this.filaDato(doc, 'Cliente', data.clienteNombre, M, y);
    if (data.tipoComprobante === 'FACTURA') {
      y = this.filaDato(doc, 'RUC', data.ruc || '—', M, y);
      y = this.filaDato(doc, 'Razón social', data.razonSocial || '—', M, y);
    } else {
      y = this.filaDato(doc, 'DNI', data.clienteDni || '—', M, y);
    }
    if (data.clienteTelefono) y = this.filaDato(doc, 'Teléfono', data.clienteTelefono, M, y);
    y = this.filaDato(doc, 'Fecha de emisión', this.formatFecha(data.fechaEmision), M, y);
    y += 4;

    // Detalle
    y = this.tituloSeccion(doc, 'DETALLE DEL SERVICIO', M, y, W);
    // Cabecera de tabla
    doc.setFillColor(247, 245, 240);
    doc.rect(M, y, W - 2 * M, 8, 'F');
    doc.setFontSize(8.5);
    doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
    doc.setFont('helvetica', 'bold');
    doc.text('DESCRIPCIÓN', M + 3, y + 5.4);
    doc.text('IMPORTE (S/)', W - M - 3, y + 5.4, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += 8;

    doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    doc.setFontSize(10);
    doc.text(`Servicio funerario — ${data.difuntoNombre}`, M + 3, y + 6);
    doc.text(this.money(data.subtotal), W - M - 3, y + 6, { align: 'right' });
    y += 10;
    doc.setDrawColor(this.line.r, this.line.g, this.line.b);
    doc.line(M, y, W - M, y);
    y += 6;

    // Totales
    const tX = W - M - 60;
    y = this.filaTotal(doc, 'Subtotal', this.money(data.subtotal), tX, W - M, y, false);
    y = this.filaTotal(doc, 'IGV (18%)', this.money(data.igv), tX, W - M, y, false);
    y = this.filaTotal(doc, 'TOTAL', this.money(data.total), tX, W - M, y, true);

    // Monto en letras
    y += 4;
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    const son = doc.splitTextToSize(this.numeroALetras(data.total), W - 2 * M);
    doc.text(son, M, y);
    doc.setFont('helvetica', 'normal');

    this.pieDePagina(doc, M, W);
    doc.save(`${data.tipoComprobante.toLowerCase()}-${(data.numeroComprobante || data.idComprobante)
      .toString()
      .replace(/[^\w-]/g, '')}.pdf`);
  }

  // ==================== Recibo de pago ====================
  descargarRecibo(data: ReciboPdfData): void {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const M = 18;
    const W = doc.internal.pageSize.getWidth();

    let y = this.encabezadoEmpresa(doc, M, W);

    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    doc.text('RECIBO DE PAGO', W - M, 24, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
    const numero = data.numeroRecibo || `N.º ${String(data.idPago).padStart(6, '0')}`;
    doc.text(numero, W - M, 30, { align: 'right' });

    y += 8;
    y = this.filaDato(doc, 'Fecha', this.formatFecha(data.fechaPago), M, y);
    y = this.filaDato(doc, 'Recibí de', data.clienteNombre, M, y);
    y = this.filaDato(doc, 'Por concepto de', `Pago del ${data.comprobanteNumero}`, M, y);
    y = this.filaDato(doc, 'Servicio', data.difuntoNombre, M, y);
    y = this.filaDato(doc, 'Método de pago', this.metodoLabel(data.metodoPago), M, y);
    y += 6;

    // Monto destacado
    doc.setFillColor(247, 245, 240);
    doc.roundedRect(M, y, W - 2 * M, 20, 2, 2, 'F');
    doc.setFontSize(9);
    doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
    doc.text('MONTO PAGADO', M + 6, y + 8);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    doc.text(`S/ ${this.money(data.monto)}`, W - M - 6, y + 13, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += 25;

    // Monto en letras
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    doc.text(this.numeroALetras(data.monto), M, y);
    doc.setFont('helvetica', 'normal');
    y += 9;

    // Estado de cuenta del comprobante
    y = this.tituloSeccion(doc, 'ESTADO DE CUENTA', M, y, W);
    y = this.filaTotal(doc, 'Total del comprobante', this.money(data.totalComprobante), W - M - 70, W - M, y, false);
    y = this.filaTotal(
      doc,
      data.saldoRestante > 0.009 ? 'Saldo pendiente' : 'Saldo pendiente (cancelado)',
      this.money(data.saldoRestante),
      W - M - 70,
      W - M,
      y,
      true,
    );

    // Firma
    y += 24;
    doc.setDrawColor(this.line.r, this.line.g, this.line.b);
    doc.line(W / 2 + 10, y, W - M, y);
    doc.setFontSize(9);
    doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
    doc.text('Recibido por', (W / 2 + 10 + (W - M)) / 2, y + 5, { align: 'center' });

    this.pieDePagina(doc, M, W);
    doc.save(`recibo-${(data.numeroRecibo || data.idPago).toString().replace(/[^\w-]/g, '')}.pdf`);
  }

  // ==================== Helpers de dibujo ====================
  private encabezadoEmpresa(doc: jsPDF, M: number, W: number): number {
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    doc.text(EMPRESA.nombre, M, 24);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
    doc.text(EMPRESA.direccion, M, 30);
    doc.text(`Tel. ${EMPRESA.telefono}   ${EMPRESA.correo}`, M, 35);
    // línea dorada
    doc.setDrawColor(this.gold.r, this.gold.g, this.gold.b);
    doc.setLineWidth(0.8);
    doc.line(M, 40, W - M, 40);
    return 48;
  }

  private tituloSeccion(doc: jsPDF, texto: string, M: number, y: number, W: number): number {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.gold.r, this.gold.g, this.gold.b);
    doc.text(texto, M, y);
    doc.setFont('helvetica', 'normal');
    doc.setDrawColor(this.line.r, this.line.g, this.line.b);
    doc.setLineWidth(0.3);
    doc.line(M, y + 2.5, W - M, y + 2.5);
    return y + 9;
  }

  private filaDato(doc: jsPDF, etiqueta: string, valor: string, M: number, y: number): number {
    doc.setFontSize(9.5);
    doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
    doc.text(`${etiqueta}:`, M, y);
    doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    doc.text(valor, M + 38, y);
    return y + 6.5;
  }

  private filaTotal(
    doc: jsPDF,
    etiqueta: string,
    valor: string,
    x1: number,
    x2: number,
    y: number,
    destacado: boolean,
  ): number {
    if (destacado) {
      doc.setFillColor(this.ink.r, this.ink.g, this.ink.b);
      doc.roundedRect(x1 - 2, y - 4.5, x2 - x1 + 4, 9, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
    } else {
      doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
    }
    doc.text(etiqueta, x1, y);
    doc.text(`S/ ${valor}`, x2, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    return y + (destacado ? 11 : 7);
  }

  private pieDePagina(doc: jsPDF, M: number, W: number): void {
    const H = doc.internal.pageSize.getHeight();
    doc.setDrawColor(this.line.r, this.line.g, this.line.b);
    doc.setLineWidth(0.3);
    doc.line(M, H - 22, W - M, H - 22);
    doc.setFontSize(8.5);
    doc.setTextColor(this.gold.r, this.gold.g, this.gold.b);
    doc.setFont('helvetica', 'italic');
    doc.text(EMPRESA.lema, W / 2, H - 16, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
    doc.text(
      `Documento generado el ${this.formatFecha(new Date().toISOString())} — ${EMPRESA.nombre}`,
      W / 2,
      H - 11,
      { align: 'center' },
    );
  }

  // ==================== Helpers de formato ====================
  private money(n: number): string {
    return (n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private formatFecha(iso: string | null): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  private metodoLabel(m: string): string {
    switch (m) {
      case 'EFECTIVO': return 'Efectivo';
      case 'TARJETA': return 'Tarjeta';
      case 'TRANSFERENCIA': return 'Transferencia';
      case 'YAPE': return 'Yape';
      case 'PLIN': return 'Plin';
      default: return m;
    }
  }

  // ==================== Número a letras (español) ====================
  numeroALetras(monto: number): string {
    const entero = Math.floor(monto);
    const centavos = Math.round((monto - entero) * 100);
    const palabras = entero === 0 ? 'CERO' : this.enteroALetras(entero);
    return `SON: ${palabras} CON ${String(centavos).padStart(2, '0')}/100 SOLES`;
  }

  private enteroALetras(num: number): string {
    let letras = '';
    if (Math.floor(num / 1000000) > 0) {
      const millones = Math.floor(num / 1000000);
      letras += (millones === 1 ? 'UN MILLON' : this.centenasALetras(millones) + ' MILLONES') + ' ';
      num = num % 1000000;
    }
    if (Math.floor(num / 1000) > 0) {
      const miles = Math.floor(num / 1000);
      letras += (miles === 1 ? 'MIL' : this.centenasALetras(miles) + ' MIL') + ' ';
      num = num % 1000;
    }
    if (num > 0) letras += this.centenasALetras(num);
    return letras.trim();
  }

  private centenasALetras(num: number): string {
    const centenas = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
    if (num === 100) return 'CIEN';
    const c = Math.floor(num / 100);
    const resto = num % 100;
    return `${c > 0 ? centenas[c] + ' ' : ''}${this.decenasALetras(resto)}`.trim();
  }

  private decenasALetras(num: number): string {
    const unidades = ['', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
    const especiales: Record<number, string> = {
      10: 'DIEZ', 11: 'ONCE', 12: 'DOCE', 13: 'TRECE', 14: 'CATORCE', 15: 'QUINCE', 16: 'DIECISEIS',
      17: 'DIECISIETE', 18: 'DIECIOCHO', 19: 'DIECINUEVE', 20: 'VEINTE', 21: 'VEINTIUNO', 22: 'VEINTIDOS',
      23: 'VEINTITRES', 24: 'VEINTICUATRO', 25: 'VEINTICINCO', 26: 'VEINTISEIS', 27: 'VEINTISIETE',
      28: 'VEINTIOCHO', 29: 'VEINTINUEVE',
    };
    const decenas = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
    if (num === 0) return '';
    if (num < 10) return unidades[num];
    if (especiales[num]) return especiales[num];
    const d = Math.floor(num / 10);
    const u = num % 10;
    return u === 0 ? decenas[d] : `${decenas[d]} Y ${unidades[u]}`;
  }

  // ==================== Reporte financiero ====================
  descargarReporte(data: ReportePdfData): void {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const M = 18;
    const W = doc.internal.pageSize.getWidth();

    let y = this.encabezadoEmpresa(doc, M, W);

    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
    doc.text('REPORTE FINANCIERO', W - M, 24, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
    doc.text(`Periodo: ${data.periodo}`, W - M, 30, { align: 'right' });

    y += 4;

    // Tarjetas de resumen (2 x 2)
    const cardW = (W - 2 * M - 8) / 2;
    const cardH = 20;
    const resumen: [string, string][] = [
      ['Facturado', `S/ ${this.money(data.facturado)}`],
      ['Cobrado', `S/ ${this.money(data.cobrado)}`],
      ['Por cobrar', `S/ ${this.money(data.porCobrar)}`],
      ['Comprobantes emitidos', String(data.numComprobantes)],
    ];
    resumen.forEach((item, i) => {
      const cx = M + (i % 2) * (cardW + 8);
      const cy = y + Math.floor(i / 2) * (cardH + 6);
      doc.setFillColor(247, 245, 240);
      doc.roundedRect(cx, cy, cardW, cardH, 2, 2, 'F');
      doc.setFontSize(8.5);
      doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
      doc.text(item[0].toUpperCase(), cx + 6, cy + 7);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
      doc.text(item[1], cx + 6, cy + 15);
      doc.setFont('helvetica', 'normal');
    });
    y += 2 * cardH + 6 + 10;

    // Tabla de deudores
    y = this.tituloSeccion(doc, `CUENTAS POR COBRAR (${data.deudores.length})`, M, y, W);
    if (data.deudores.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
      doc.text('No hay deudas pendientes en el periodo. ¡Todo cobrado!', M, y + 2);
    } else {
      // Cabecera
      doc.setFillColor(247, 245, 240);
      doc.rect(M, y, W - 2 * M, 8, 'F');
      doc.setFontSize(8);
      doc.setTextColor(this.ash.r, this.ash.g, this.ash.b);
      doc.setFont('helvetica', 'bold');
      const colCliente = M + 3;
      const colComp = M + 70;
      const colTotal = W - M - 78;
      const colPag = W - M - 42;
      const colSaldo = W - M - 3;
      doc.text('CLIENTE', colCliente, y + 5.4);
      doc.text('COMPROBANTE', colComp, y + 5.4);
      doc.text('TOTAL', colTotal, y + 5.4, { align: 'right' });
      doc.text('PAGADO', colPag, y + 5.4, { align: 'right' });
      doc.text('SALDO', colSaldo, y + 5.4, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      y += 8;

      const H = doc.internal.pageSize.getHeight();
      for (const d of data.deudores) {
        if (y > H - 30) {
          doc.addPage();
          y = 24;
        }
        doc.setFontSize(9);
        doc.setTextColor(this.ink.r, this.ink.g, this.ink.b);
        doc.text(this.truncar(d.cliente, 32), colCliente, y + 5);
        doc.text(this.truncar(d.comprobante, 20), colComp, y + 5);
        doc.text(this.money(d.total), colTotal, y + 5, { align: 'right' });
        doc.text(this.money(d.pagado), colPag, y + 5, { align: 'right' });
        doc.setTextColor(198, 90, 90);
        doc.text(this.money(d.saldo), colSaldo, y + 5, { align: 'right' });
        doc.setDrawColor(this.line.r, this.line.g, this.line.b);
        doc.setLineWidth(0.2);
        doc.line(M, y + 8, W - M, y + 8);
        y += 8.5;
      }
    }

    this.pieDePagina(doc, M, W);
    doc.save(`reporte-financiero-${data.periodo.replace(/[^\w]/g, '-').toLowerCase()}.pdf`);
  }

  private truncar(s: string, n: number): string {
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }
}
