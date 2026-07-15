import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { map } from 'rxjs/operators';

import { Modal } from '../../shared/components/modal/modal';
import { SearchBar } from '../../shared/components/search-bar/search-bar';
import { SuccessModal } from '../../shared/components/success-modal/success-modal';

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

type Tab = 'presupuestos' | 'facturacion' | 'pagos' | 'deudas';

@Component({
  selector: 'app-financiera',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe, Modal, SearchBar, SuccessModal],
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
    montoEstimado: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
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
    subtotal: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    estado: new FormControl<EstadoComprobante>('EMITIDA', [Validators.required]),
  });

  // --- Pagos ---
  pagoModalOpen = false;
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
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarTodo();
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
  }

  onSearchChange(value: string) {
    this.searchText = value;
  }

  onFilterChange(value: string) {
    this.filterValue = value;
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
      if (!q) return true;
      return `${this.nombreClienteDeServicio(c.idServicio)} ${this.nombreDifuntoDeServicio(c.idServicio)}`.toLowerCase().includes(q);
    });
  }

  get comprobantesFiltrados(): ComprobanteListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.comprobantes.filter((c) => {
      if (this.filterValue !== 'todos' && c.estado !== this.filterValue) return false;
      if (!q) return true;
      return `${c.numeroComprobante ?? ''} ${this.nombreClienteDeServicio(c.idServicio)}`.toLowerCase().includes(q);
    });
  }

  get pagosFiltrados(): PagoListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.pagos.filter((p) => {
      if (this.filterValue !== 'todos' && p.metodoPago !== this.filterValue) return false;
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
        const pendiente = (c.total || 0) - this.pagadoDeComprobante(c.idComprobante) > 0.009;
        if (this.filterValue === 'pendiente' && !pendiente) return false;
        if (this.filterValue === 'pagado' && pendiente) return false;
        if (!q) return true;
        return this.nombreClienteDeServicio(c.idServicio).toLowerCase().includes(q);
      });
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

  closeFacturaModal() {
    this.facturaModalOpen = false;
    this.difuntoDropdownOpen = false;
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
            this.saving = false;
            this.facturaModalOpen = false;
            this.cargarTodo();
            this.successMessage = esNuevo ? 'Comprobante registrado exitosamente.' : 'Comprobante actualizado exitosamente.';
            this.successOpen = true;
            this.cdr.detectChanges();
          },
          error: (err) => this.onSaveError(err, 'No se pudo guardar el comprobante.'),
        });
      },
      error: (err) => this.onSaveError(err, 'No se pudo registrar el servicio del difunto.'),
    });
  }

  // --- Pagos ---
  openCreatePago() {
    this.formError = '';
    this.pagoForm.reset({ idComprobante: null, fechaPago: '', monto: null, metodoPago: 'EFECTIVO', numeroRecibo: '' });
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
    this.saving = true;

    this.pagoService
      .crear({
        idComprobante: v.idComprobante!,
        fechaPago: v.fechaPago || null,
        monto: v.monto!,
        metodoPago: v.metodoPago!,
        estadoPago: 'CONFIRMADO',
        numeroRecibo: v.numeroRecibo ? v.numeroRecibo.trim() : null,
      })
      .subscribe({
        next: () => {
          this.saving = false;
          this.pagoModalOpen = false;
          this.cargarTodo();
          this.successMessage = 'Pago registrado exitosamente.';
          this.successOpen = true;
          this.cdr.detectChanges();
        },
        error: (err) => this.onSaveError(err, 'No se pudo registrar el pago.'),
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
