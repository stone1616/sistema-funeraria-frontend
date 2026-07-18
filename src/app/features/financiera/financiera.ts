import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { map } from 'rxjs/operators';

import { Modal } from '../../shared/components/modal/modal';
import { SearchBar } from '../../shared/components/search-bar/search-bar';
import { SuccessModal } from '../../shared/components/success-modal/success-modal';
import { Pagination } from '../../shared/components/pagination/pagination';

import { ServicioService } from '../servicios-funerarios/servicio.service';
import { ServicioListItem } from '../servicios-funerarios/servicio.model';
import { DifuntosService } from '../difuntos/difuntos.service';
import { DifuntoListItem } from '../difuntos/difuntos.model';
import { ClienteService } from '../cliente/cliente.service';
import { ClienteListItem } from '../cliente/cliente.model';

import { CotizacionService } from './cotizacion.service';
import { CotizacionListItem, EstadoCotizacion } from './cotizacion.model';
import { ComprobanteService } from './comprobante.service';
import { ComprobanteListItem, EstadoComprobante, TipoComprobante } from './comprobante.model';
import { PagoService } from './pago.service';
import { PagoListItem, MetodoPago } from './pago.model';
import { PdfService } from './pdf.service';

type Tab = 'presupuestos' | 'facturacion' | 'pagos' | 'deudas';

@Component({
  selector: 'app-financiera',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe, Modal, SearchBar, SuccessModal, Pagination],
  templateUrl: './financiera.html',
  styleUrl: './financiera.css',
})
export class Financiera implements OnInit {
  activeTab: Tab = 'presupuestos';

  servicios: ServicioListItem[] = [];
  difuntos: DifuntoListItem[] = [];
  clientes: ClienteListItem[] = [];
  cotizaciones: CotizacionListItem[] = [];
  comprobantes: ComprobanteListItem[] = [];
  pagos: PagoListItem[] = [];

  loading = false;
  errorMsg = '';
  searchText = '';
  filterValue = 'todos';
  fechaDesde = '';
  fechaHasta = '';

  // Paginación (cliente)
  page = 1;
  readonly pageSize = 10;

  // Historial de pagos de un comprobante
  historialOpen = false;
  historialComprobante: ComprobanteListItem | null = null;

  saving = false;
  formError = '';

  successOpen = false;
  successMessage = '';

  // --- Difunto picker compartido ---
  difuntoQuery = '';
  difuntoDropdownOpen = false;
  selectedDifunto: DifuntoListItem | null = null;

  // --- Presupuesto (Cotización) ---
  presupuestoModalOpen = false;
  editingCotizacionId: number | null = null;
  presupuestoForm = new FormGroup({
    idDifunto: new FormControl<number | null>(null, [Validators.required]),
    montoEstimado: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
    fechaCotizacion: new FormControl(''),
    estado: new FormControl<EstadoCotizacion>('PENDIENTE', [Validators.required]),
  });

  // --- Facturación (Comprobante) ---
  facturaModalOpen = false;
  editingComprobanteId: number | null = null;
  facturaForm = new FormGroup({
    idDifunto: new FormControl<number | null>(null, [Validators.required]),
    tipoComprobante: new FormControl<TipoComprobante>('BOLETA', [Validators.required]),
    numeroComprobante: new FormControl(''),
    ruc: new FormControl(''),
    razonSocial: new FormControl(''),
    fechaEmision: new FormControl(''),
    subtotal: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
    estado: new FormControl<EstadoComprobante>('EMITIDA', [Validators.required]),
  });

  // --- Pagos ---
  pagoModalOpen = false;
  editingPagoId: number | null = null;
  deletingPago: PagoListItem | null = null;
  anulandoComprobante: ComprobanteListItem | null = null;
  cotizacionEnConversion: CotizacionListItem | null = null;
  pagoForm = new FormGroup({
    idComprobante: new FormControl<number | null>(null, [Validators.required]),
    fechaPago: new FormControl(''),
    monto: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
    metodoPago: new FormControl<MetodoPago>('EFECTIVO', [Validators.required]),
    numeroRecibo: new FormControl(''),
  });

  constructor(
    private servicioService: ServicioService,
    private difuntosService: DifuntosService,
    private clienteService: ClienteService,
    private cotizacionService: CotizacionService,
    private comprobanteService: ComprobanteService,
    private pagoService: PagoService,
    private pdfService: PdfService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarTodo();

    // Una factura exige RUC (11 dígitos) y razón social; una boleta no.
    this.facturaForm.controls.tipoComprobante.valueChanges.subscribe((tipo) => {
      const ruc = this.facturaForm.controls.ruc;
      const razonSocial = this.facturaForm.controls.razonSocial;
      if (tipo === 'FACTURA') {
        ruc.setValidators([Validators.required, Validators.pattern(/^\d{11}$/)]);
        razonSocial.setValidators([Validators.required]);
      } else {
        ruc.clearValidators();
        razonSocial.clearValidators();
      }
      ruc.updateValueAndValidity();
      razonSocial.updateValueAndValidity();
    });
  }

  cargarTodo() {
    this.loading = true;
    this.errorMsg = '';

    forkJoin({
      servicios: this.servicioService.listar(),
      difuntos: this.difuntosService.listar(),
      clientes: this.clienteService.listar(),
      cotizaciones: this.cotizacionService.listar(),
      comprobantes: this.comprobanteService.listar(),
      pagos: this.pagoService.listar(),
    }).subscribe({
      next: (res) => {
        this.servicios = res.servicios.data;
        this.difuntos = res.difuntos.data;
        this.clientes = res.clientes.data;
        this.cotizaciones = res.cotizaciones.data;
        this.comprobantes = res.comprobantes.data;
        this.pagos = res.pagos.data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMsg = 'No se pudo cargar la información. Verifica tu conexión con el servidor.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  setTab(tab: Tab) {
    this.activeTab = tab;
    this.searchText = '';
    this.filterValue = 'todos';
    this.fechaDesde = '';
    this.fechaHasta = '';
    this.page = 1;
  }

  onSearchChange(value: string) {
    this.searchText = value;
    this.page = 1;
  }

  onFilterChange(value: string) {
    this.filterValue = value;
    this.page = 1;
  }

  onFechaDesdeChange(value: string) {
    this.fechaDesde = value;
    this.page = 1;
  }

  onFechaHastaChange(value: string) {
    this.fechaHasta = value;
    this.page = 1;
  }

  onPageChange(p: number) {
    this.page = p;
  }

  // ¿La fecha (ISO) cae dentro del rango desde/hasta seleccionado? (rango opcional)
  private enRango(fechaIso: string | null): boolean {
    if (!this.fechaDesde && !this.fechaHasta) return true;
    if (!fechaIso) return false;
    const f = fechaIso.slice(0, 10); // YYYY-MM-DD
    if (this.fechaDesde && f < this.fechaDesde) return false;
    if (this.fechaHasta && f > this.fechaHasta) return false;
    return true;
  }

  private paginar<T>(lista: T[]): T[] {
    const inicio = (this.page - 1) * this.pageSize;
    return lista.slice(inicio, inicio + this.pageSize);
  }

  // --- Resumen ---
  get facturadoEsteMes(): number {
    const hoy = new Date();
    return this.comprobantes
      .filter((c) => c.estado === 'EMITIDA' && c.fechaEmision)
      .filter((c) => {
        const f = new Date(c.fechaEmision!);
        return f.getMonth() === hoy.getMonth() && f.getFullYear() === hoy.getFullYear();
      })
      .reduce((sum, c) => sum + (c.total || 0), 0);
  }

  get totalCobrado(): number {
    return this.pagos.reduce((sum, p) => sum + (p.monto || 0), 0);
  }

  get totalPorCobrar(): number {
    return this.comprobantes
      .filter((c) => c.estado === 'EMITIDA')
      .reduce((sum, c) => sum + Math.max(0, (c.total || 0) - this.pagadoDeComprobante(c.idComprobante)), 0);
  }

  get presupuestosPendientes(): number {
    return this.cotizaciones.filter((c) => c.estado === 'PENDIENTE').length;
  }

  // --- Helpers de resolución ---
  servicioDe(idServicio: number): ServicioListItem | undefined {
    return this.servicios.find((s) => s.idServicio === idServicio);
  }

  difuntoDeServicio(idServicio: number): DifuntoListItem | undefined {
    const s = this.servicioDe(idServicio);
    return s ? this.difuntos.find((d) => d.idDifunto === s.idDifunto) : undefined;
  }

  clienteDeServicio(idServicio: number): ClienteListItem | undefined {
    const s = this.servicioDe(idServicio);
    return s ? this.clientes.find((c) => c.idCliente === s.idCliente) : undefined;
  }

  nombreDifuntoDeServicio(idServicio: number): string {
    const d = this.difuntoDeServicio(idServicio);
    return d ? `${d.nombres} ${d.apellidos}` : `Servicio #${idServicio}`;
  }

  nombreClienteDeServicio(idServicio: number): string {
    const c = this.clienteDeServicio(idServicio);
    return c ? `${c.nombres} ${c.apellidos}` : `Cliente del servicio #${idServicio}`;
  }

  comprobanteDe(idComprobante: number): ComprobanteListItem | undefined {
    return this.comprobantes.find((c) => c.idComprobante === idComprobante);
  }

  pagadoDeComprobante(idComprobante: number): number {
    return this.pagos
      .filter((p) => p.idComprobante === idComprobante)
      .reduce((sum, p) => sum + (p.monto || 0), 0);
  }

  saldoTrasPago(pago: PagoListItem): number {
    const comprobante = this.comprobanteDe(pago.idComprobante);
    if (!comprobante) return 0;

    const pagosComprobante = this.pagos
      .filter((p) => p.idComprobante === pago.idComprobante)
      .sort((a, b) => new Date(a.fechaPago ?? 0).getTime() - new Date(b.fechaPago ?? 0).getTime());

    let acumulado = 0;
    for (const p of pagosComprobante) {
      acumulado += p.monto || 0;
      if (p.idPago === pago.idPago) break;
    }

    return Math.max(0, (comprobante.total || 0) - acumulado);
  }

  // --- Listas filtradas ---
  get presupuestosFiltrados(): CotizacionListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.cotizaciones.filter((c) => {
      if (this.filterValue !== 'todos' && c.estado !== this.filterValue) return false;
      if (!this.enRango(c.fechaCotizacion)) return false;
      if (!q) return true;
      return `${this.nombreClienteDeServicio(c.idServicio)} ${this.nombreDifuntoDeServicio(c.idServicio)}`.toLowerCase().includes(q);
    });
  }

  get comprobantesFiltrados(): ComprobanteListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.comprobantes.filter((c) => {
      if (this.filterValue !== 'todos' && c.estado !== this.filterValue) return false;
      if (!this.enRango(c.fechaEmision)) return false;
      if (!q) return true;
      return `${c.numeroComprobante ?? ''} ${this.nombreClienteDeServicio(c.idServicio)}`.toLowerCase().includes(q);
    });
  }

  get pagosFiltrados(): PagoListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.pagos.filter((p) => {
      if (this.filterValue !== 'todos' && p.metodoPago !== this.filterValue) return false;
      if (!this.enRango(p.fechaPago)) return false;
      if (!q) return true;
      const comprobante = this.comprobanteDe(p.idComprobante);
      const cliente = comprobante ? this.nombreClienteDeServicio(comprobante.idServicio) : '';
      return `${comprobante?.numeroComprobante ?? ''} ${cliente}`.toLowerCase().includes(q);
    });
  }

  get deudasFiltradas(): ComprobanteListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.comprobantes
      .filter((c) => c.estado === 'EMITIDA')
      .filter((c) => {
        if (!this.enRango(c.fechaEmision)) return false;
        const pendiente = (c.total || 0) - this.pagadoDeComprobante(c.idComprobante) > 0.009;
        if (this.filterValue === 'pendiente' && !pendiente) return false;
        if (this.filterValue === 'pagado' && pendiente) return false;
        if (!q) return true;
        return this.nombreClienteDeServicio(c.idServicio).toLowerCase().includes(q);
      });
  }

  // --- Listas paginadas (lo que se muestra en la tabla) ---
  get presupuestosPagina(): CotizacionListItem[] {
    return this.paginar(this.presupuestosFiltrados);
  }
  get comprobantesPagina(): ComprobanteListItem[] {
    return this.paginar(this.comprobantesFiltrados);
  }
  get pagosPagina(): PagoListItem[] {
    return this.paginar(this.pagosFiltrados);
  }
  get deudasPagina(): ComprobanteListItem[] {
    return this.paginar(this.deudasFiltradas);
  }

  get totalActual(): number {
    switch (this.activeTab) {
      case 'presupuestos': return this.presupuestosFiltrados.length;
      case 'facturacion': return this.comprobantesFiltrados.length;
      case 'pagos': return this.pagosFiltrados.length;
      case 'deudas': return this.deudasFiltradas.length;
    }
  }

  // --- Historial de pagos ---
  pagosDeComprobante(idComprobante: number): PagoListItem[] {
    return this.pagos
      .filter((p) => p.idComprobante === idComprobante)
      .sort((a, b) => new Date(a.fechaPago ?? 0).getTime() - new Date(b.fechaPago ?? 0).getTime());
  }

  abrirHistorial(comprobante: ComprobanteListItem) {
    this.historialComprobante = comprobante;
    this.historialOpen = true;
  }

  cerrarHistorial() {
    this.historialOpen = false;
    this.historialComprobante = null;
  }

  metodoLabel(m: MetodoPago): string {
    switch (m) {
      case 'EFECTIVO': return 'Efectivo';
      case 'TARJETA': return 'Tarjeta';
      case 'TRANSFERENCIA': return 'Transferencia';
      case 'YAPE': return 'Yape';
      case 'PLIN': return 'Plin';
    }
  }

  // --- Reporte financiero en PDF ---
  descargarReporte() {
    const deudores = this.comprobantes
      .filter((c) => c.estado === 'EMITIDA')
      .filter((c) => this.enRango(c.fechaEmision))
      .map((c) => {
        const pagado = this.pagadoDeComprobante(c.idComprobante);
        return {
          cliente: this.nombreClienteDeServicio(c.idServicio),
          comprobante: c.numeroComprobante || `Comprobante #${c.idComprobante}`,
          total: c.total || 0,
          pagado,
          saldo: Math.max(0, (c.total || 0) - pagado),
        };
      })
      .filter((d) => d.saldo > 0.009);

    const comprobantesPeriodo = this.comprobantes.filter((c) => c.estado === 'EMITIDA' && this.enRango(c.fechaEmision));
    const facturado = comprobantesPeriodo.reduce((sum, c) => sum + (c.total || 0), 0);
    const cobrado = this.pagos
      .filter((p) => this.enRango(p.fechaPago))
      .reduce((sum, p) => sum + (p.monto || 0), 0);

    this.pdfService.descargarReporte({
      periodo: this.etiquetaPeriodo(),
      facturado,
      cobrado,
      porCobrar: deudores.reduce((sum, d) => sum + d.saldo, 0),
      numComprobantes: comprobantesPeriodo.length,
      presupuestosPendientes: this.presupuestosPendientes,
      deudores,
    });
  }

  private etiquetaPeriodo(): string {
    if (this.fechaDesde || this.fechaHasta) {
      const desde = this.fechaDesde || 'inicio';
      const hasta = this.fechaHasta || 'hoy';
      return `${desde} a ${hasta}`;
    }
    const hoy = new Date();
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    return `${meses[hoy.getMonth()]} ${hoy.getFullYear()}`;
  }

  // --- Difunto picker ---
  get filteredDifuntos(): DifuntoListItem[] {
    const q = this.difuntoQuery.trim().toLowerCase();
    if (!q) return this.difuntos.slice(0, 8);
    return this.difuntos
      .filter((d) => `${d.nombres} ${d.apellidos} ${d.dni ?? ''}`.toLowerCase().includes(q))
      .slice(0, 8);
  }

  onDifuntoQueryChange(value: string) {
    this.difuntoQuery = value;
    this.difuntoDropdownOpen = true;
    if (this.selectedDifunto && value !== `${this.selectedDifunto.nombres} ${this.selectedDifunto.apellidos}`) {
      this.selectedDifunto = null;
      this.presupuestoForm.controls.idDifunto.setValue(null);
      this.facturaForm.controls.idDifunto.setValue(null);
    }
  }

  selectDifunto(difunto: DifuntoListItem) {
    this.selectedDifunto = difunto;
    this.difuntoQuery = `${difunto.nombres} ${difunto.apellidos}`;
    this.presupuestoForm.controls.idDifunto.setValue(difunto.idDifunto);
    this.facturaForm.controls.idDifunto.setValue(difunto.idDifunto);
    this.difuntoDropdownOpen = false;
  }

  onDifuntoBlur() {
    this.presupuestoForm.controls.idDifunto.markAsTouched();
    this.facturaForm.controls.idDifunto.markAsTouched();
    setTimeout(() => (this.difuntoDropdownOpen = false), 150);
  }

  private obtenerOCrearServicio(idDifunto: number, tipoServicio: string, fecha: string | null) {
    const existente = this.servicios.find((s) => s.idDifunto === idDifunto);
    if (existente) return of(existente.idServicio);

    return this.servicioService
      .crear({
        idDifunto,
        parentescoCliente: null,
        tipoServicio,
        fechaServicio: fecha || new Date().toISOString(),
        estado: 'EN_VELACION',
        descripcion: null,
        costoTotal: null,
      })
      .pipe(map((res) => res.data.idServicio));
  }

  // --- Presupuesto ---
  openCreatePresupuesto() {
    this.editingCotizacionId = null;
    this.formError = '';
    this.presupuestoForm.reset({ idDifunto: null, montoEstimado: null, fechaCotizacion: '', estado: 'PENDIENTE' });
    this.difuntoQuery = '';
    this.selectedDifunto = null;
    this.presupuestoModalOpen = true;
  }

  openEditPresupuesto(item: CotizacionListItem) {
    this.formError = '';
    this.editingCotizacionId = item.idCotizacion;
    this.presupuestoForm.reset({
      idDifunto: null,
      montoEstimado: item.montoEstimado,
      fechaCotizacion: item.fechaCotizacion ? item.fechaCotizacion.slice(0, 16) : '',
      estado: item.estado,
    });
    const difunto = this.difuntoDeServicio(item.idServicio);
    this.selectedDifunto = difunto ?? null;
    this.difuntoQuery = difunto ? `${difunto.nombres} ${difunto.apellidos}` : this.nombreDifuntoDeServicio(item.idServicio);
    this.presupuestoForm.controls.idDifunto.setValue(difunto?.idDifunto ?? null);
    this.presupuestoModalOpen = true;
  }

  closePresupuestoModal() {
    this.presupuestoModalOpen = false;
    this.difuntoDropdownOpen = false;
  }

  submitPresupuesto() {
    this.formError = '';

    if (this.presupuestoForm.invalid) {
      this.presupuestoForm.markAllAsTouched();
      if (this.presupuestoForm.controls.idDifunto.invalid) this.formError = 'Selecciona un difunto.';
      return;
    }

    const v = this.presupuestoForm.getRawValue();
    this.saving = true;
    const esNuevo = !this.editingCotizacionId;

    this.obtenerOCrearServicio(v.idDifunto!, 'Presupuesto', v.fechaCotizacion).subscribe({
      next: (idServicio) => {
        const request = {
          idServicio,
          montoEstimado: v.montoEstimado!,
          fechaCotizacion: v.fechaCotizacion || null,
          estado: v.estado!,
        };
        const op = this.editingCotizacionId
          ? this.cotizacionService.actualizar(this.editingCotizacionId, request)
          : this.cotizacionService.crear(request);

        op.subscribe({
          next: () => {
            this.saving = false;
            this.presupuestoModalOpen = false;
            this.cargarTodo();
            this.successMessage = esNuevo ? 'Presupuesto registrado exitosamente.' : 'Presupuesto actualizado exitosamente.';
            this.successOpen = true;
            this.cdr.detectChanges();
          },
          error: (err) => this.onSaveError(err, 'No se pudo guardar el presupuesto.'),
        });
      },
      error: (err) => this.onSaveError(err, 'No se pudo registrar el servicio del difunto.'),
    });
  }

  convertirAFactura(item: CotizacionListItem) {
    this.editingComprobanteId = null;
    this.cotizacionEnConversion = item;
    this.formError = '';
    this.facturaForm.reset({
      idDifunto: null,
      tipoComprobante: 'BOLETA',
      numeroComprobante: '',
      ruc: '',
      razonSocial: '',
      fechaEmision: '',
      subtotal: item.montoEstimado,
      estado: 'EMITIDA',
    });
    const difunto = this.difuntoDeServicio(item.idServicio);
    this.selectedDifunto = difunto ?? null;
    this.difuntoQuery = difunto ? `${difunto.nombres} ${difunto.apellidos}` : this.nombreDifuntoDeServicio(item.idServicio);
    this.facturaForm.controls.idDifunto.setValue(difunto?.idDifunto ?? null);
    this.setTab('facturacion');
    this.facturaModalOpen = true;
  }

  // --- Facturación ---
  get igvCalculado(): number {
    const subtotal = this.facturaForm.controls.subtotal.value || 0;
    return Math.round(subtotal * 0.18 * 100) / 100;
  }

  get totalCalculado(): number {
    const subtotal = this.facturaForm.controls.subtotal.value || 0;
    return Math.round((subtotal + this.igvCalculado) * 100) / 100;
  }

  openCreateFactura() {
    this.editingComprobanteId = null;
    this.cotizacionEnConversion = null;
    this.formError = '';
    this.facturaForm.reset({
      idDifunto: null,
      tipoComprobante: 'BOLETA',
      numeroComprobante: '',
      ruc: '',
      razonSocial: '',
      fechaEmision: '',
      subtotal: null,
      estado: 'EMITIDA',
    });
    this.difuntoQuery = '';
    this.selectedDifunto = null;
    this.facturaModalOpen = true;
  }

  openEditFactura(item: ComprobanteListItem) {
    this.formError = '';
    this.editingComprobanteId = item.idComprobante;
    this.cotizacionEnConversion = null;
    this.facturaForm.reset({
      idDifunto: null,
      tipoComprobante: item.tipoComprobante,
      numeroComprobante: item.numeroComprobante ?? '',
      ruc: item.ruc ?? '',
      razonSocial: item.razonSocial ?? '',
      fechaEmision: item.fechaEmision ? item.fechaEmision.slice(0, 16) : '',
      subtotal: item.subtotal,
      estado: item.estado,
    });
    const difunto = this.difuntoDeServicio(item.idServicio);
    this.selectedDifunto = difunto ?? null;
    this.difuntoQuery = difunto ? `${difunto.nombres} ${difunto.apellidos}` : this.nombreDifuntoDeServicio(item.idServicio);
    this.facturaForm.controls.idDifunto.setValue(difunto?.idDifunto ?? null);
    this.facturaModalOpen = true;
  }

  closeFacturaModal() {
    this.facturaModalOpen = false;
    this.difuntoDropdownOpen = false;
    this.cotizacionEnConversion = null;
  }

  confirmAnularComprobante(item: ComprobanteListItem) {
    this.anulandoComprobante = item;
  }

  cancelAnularComprobante() {
    this.anulandoComprobante = null;
  }

  anularComprobante() {
    if (!this.anulandoComprobante) return;
    const item = this.anulandoComprobante;
    this.comprobanteService
      .actualizar(item.idComprobante, {
        idServicio: item.idServicio,
        tipoComprobante: item.tipoComprobante,
        numeroComprobante: item.numeroComprobante,
        ruc: item.ruc,
        razonSocial: item.razonSocial,
        fechaEmision: item.fechaEmision,
        subtotal: item.subtotal ?? 0,
        igv: item.igv ?? 0,
        total: item.total,
        estado: 'ANULADA',
      })
      .subscribe({
        next: () => {
          this.anulandoComprobante = null;
          this.cargarTodo();
          this.successMessage = 'Comprobante anulado exitosamente.';
          this.successOpen = true;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.anulandoComprobante = null;
          this.errorMsg = err.error?.message || 'No se pudo anular el comprobante.';
          this.cdr.detectChanges();
        },
      });
  }

  submitFactura() {
    this.formError = '';

    if (this.facturaForm.invalid) {
      this.facturaForm.markAllAsTouched();
      if (this.facturaForm.controls.idDifunto.invalid) this.formError = 'Selecciona un difunto.';
      return;
    }

    const v = this.facturaForm.getRawValue();
    this.saving = true;
    const esNuevo = !this.editingComprobanteId;

    this.obtenerOCrearServicio(v.idDifunto!, 'Facturación', v.fechaEmision).subscribe({
      next: (idServicio) => {
        const request = {
          idServicio,
          tipoComprobante: v.tipoComprobante!,
          numeroComprobante: v.numeroComprobante ? v.numeroComprobante.trim() : null,
          ruc: v.tipoComprobante === 'FACTURA' && v.ruc ? v.ruc.trim() : null,
          razonSocial: v.tipoComprobante === 'FACTURA' && v.razonSocial ? v.razonSocial.trim() : null,
          fechaEmision: v.fechaEmision || null,
          subtotal: v.subtotal!,
          igv: this.igvCalculado,
          total: this.totalCalculado,
          estado: v.estado!,
        };
        const op = this.editingComprobanteId
          ? this.comprobanteService.actualizar(this.editingComprobanteId, request)
          : this.comprobanteService.crear(request);

        op.subscribe({
          next: () => {
            const cotizacion = this.cotizacionEnConversion;
            this.cotizacionEnConversion = null;

            if (esNuevo && cotizacion && cotizacion.estado === 'PENDIENTE') {
              // Al convertir un presupuesto en factura, se marca como aprobado.
              this.cotizacionService
                .actualizar(cotizacion.idCotizacion, {
                  idServicio: cotizacion.idServicio,
                  montoEstimado: cotizacion.montoEstimado,
                  fechaCotizacion: cotizacion.fechaCotizacion,
                  estado: 'APROBADO',
                })
                .subscribe({
                  next: () => this.finalizarGuardadoFactura(esNuevo),
                  error: () => this.finalizarGuardadoFactura(esNuevo),
                });
            } else {
              this.finalizarGuardadoFactura(esNuevo);
            }
          },
          error: (err) => this.onSaveError(err, 'No se pudo guardar el comprobante.'),
        });
      },
      error: (err) => this.onSaveError(err, 'No se pudo registrar el servicio del difunto.'),
    });
  }

  private finalizarGuardadoFactura(esNuevo: boolean) {
    this.saving = false;
    this.facturaModalOpen = false;
    this.cargarTodo();
    this.successMessage = esNuevo ? 'Comprobante registrado exitosamente.' : 'Comprobante actualizado exitosamente.';
    this.successOpen = true;
    this.cdr.detectChanges();
  }

  // --- Pagos ---
  get comprobantesPagables(): ComprobanteListItem[] {
    return this.comprobantes.filter(
      (c) => c.estado === 'EMITIDA' || (this.editingPagoId !== null && this.pagoForm.controls.idComprobante.value === c.idComprobante),
    );
  }

  get saldoComprobanteSeleccionado(): number | null {
    const idComprobante = this.pagoForm.controls.idComprobante.value;
    if (!idComprobante) return null;
    const comprobante = this.comprobanteDe(idComprobante);
    if (!comprobante) return null;

    const pagado = this.pagos
      .filter((p) => p.idComprobante === idComprobante && p.idPago !== this.editingPagoId)
      .reduce((sum, p) => sum + (p.monto || 0), 0);

    return Math.max(0, (comprobante.total || 0) - pagado);
  }

  openCreatePago() {
    this.formError = '';
    this.editingPagoId = null;
    this.pagoForm.reset({ idComprobante: null, fechaPago: '', monto: null, metodoPago: 'EFECTIVO', numeroRecibo: '' });
    this.pagoModalOpen = true;
  }

  openEditPago(item: PagoListItem) {
    this.formError = '';
    this.editingPagoId = item.idPago;
    this.pagoForm.reset({
      idComprobante: item.idComprobante,
      fechaPago: item.fechaPago ? item.fechaPago.slice(0, 16) : '',
      monto: item.monto,
      metodoPago: item.metodoPago,
      numeroRecibo: item.numeroRecibo ?? '',
    });
    this.pagoModalOpen = true;
  }

  closePagoModal() {
    this.pagoModalOpen = false;
  }

  submitPago() {
    this.formError = '';

    if (this.pagoForm.invalid) {
      this.pagoForm.markAllAsTouched();
      return;
    }

    const v = this.pagoForm.getRawValue();

    const saldo = this.saldoComprobanteSeleccionado;
    if (saldo !== null && v.monto! > saldo + 0.009) {
      this.formError = `El monto excede el saldo pendiente del comprobante (S/ ${saldo.toFixed(2)}).`;
      return;
    }

    this.saving = true;
    const esNuevo = !this.editingPagoId;

    const request = {
      idComprobante: v.idComprobante!,
      fechaPago: v.fechaPago || null,
      monto: v.monto!,
      metodoPago: v.metodoPago!,
      estadoPago: 'CONFIRMADO',
      numeroRecibo: v.numeroRecibo ? v.numeroRecibo.trim() : null,
    };

    const op = this.editingPagoId
      ? this.pagoService.actualizar(this.editingPagoId, request)
      : this.pagoService.crear(request);

    op.subscribe({
      next: () => {
        this.saving = false;
        this.pagoModalOpen = false;
        this.cargarTodo();
        this.successMessage = esNuevo ? 'Pago registrado exitosamente.' : 'Pago actualizado exitosamente.';
        this.successOpen = true;
        this.cdr.detectChanges();
      },
      error: (err) => this.onSaveError(err, 'No se pudo guardar el pago.'),
    });
  }

  confirmDeletePago(item: PagoListItem) {
    this.deletingPago = item;
  }

  cancelDeletePago() {
    this.deletingPago = null;
  }

  eliminarPago() {
    if (!this.deletingPago) return;
    this.pagoService.eliminar(this.deletingPago.idPago).subscribe({
      next: () => {
        this.deletingPago = null;
        this.cargarTodo();
        this.cdr.detectChanges();
      },
      error: () => {
        this.deletingPago = null;
        this.errorMsg = 'No se pudo eliminar el pago.';
        this.cdr.detectChanges();
      },
    });
  }

  // --- Generación de PDF ---
  descargarComprobantePdf(item: ComprobanteListItem) {
    const cliente = this.clienteDeServicio(item.idServicio);
    this.pdfService.descargarComprobante({
      tipoComprobante: item.tipoComprobante,
      numeroComprobante: item.numeroComprobante,
      idComprobante: item.idComprobante,
      fechaEmision: item.fechaEmision,
      estado: item.estado,
      clienteNombre: this.nombreClienteDeServicio(item.idServicio),
      clienteDni: cliente?.dni ?? null,
      clienteTelefono: cliente?.telefono ?? null,
      ruc: item.ruc,
      razonSocial: item.razonSocial,
      difuntoNombre: this.nombreDifuntoDeServicio(item.idServicio),
      subtotal: item.subtotal ?? Math.max(0, (item.total || 0) - (item.igv || 0)),
      igv: item.igv ?? 0,
      total: item.total,
    });
  }

  descargarReciboPdf(pago: PagoListItem) {
    const comprobante = this.comprobanteDe(pago.idComprobante);
    const numeroComprobante = comprobante?.numeroComprobante || `Comprobante #${pago.idComprobante}`;
    this.pdfService.descargarRecibo({
      numeroRecibo: pago.numeroRecibo,
      idPago: pago.idPago,
      fechaPago: pago.fechaPago,
      clienteNombre: comprobante ? this.nombreClienteDeServicio(comprobante.idServicio) : '—',
      comprobanteNumero: numeroComprobante,
      difuntoNombre: comprobante ? this.nombreDifuntoDeServicio(comprobante.idServicio) : '—',
      monto: pago.monto,
      metodoPago: pago.metodoPago,
      totalComprobante: comprobante?.total ?? 0,
      saldoRestante: this.saldoTrasPago(pago),
    });
  }

  private onSaveError(err: any, fallback: string) {
    this.saving = false;
    const data = err.error?.data;
    if (data && typeof data === 'object') {
      this.formError = Object.values(data).join(' ');
    } else {
      this.formError = err.error?.message || fallback;
    }
    this.cdr.detectChanges();
  }
}
