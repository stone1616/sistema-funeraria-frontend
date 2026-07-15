import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';

import { Modal } from '../../shared/components/modal/modal';
import { SearchBar } from '../../shared/components/search-bar/search-bar';
import { Pagination } from '../../shared/components/pagination/pagination';
import { SuccessModal } from '../../shared/components/success-modal/success-modal';

import { DifuntosService } from './difuntos.service';
import { DifuntoListItem, DifuntoRequest } from './difuntos.model';
import { ClienteService } from '../cliente/cliente.service';
import { ClienteListItem } from '../cliente/cliente.model';
import { ServicioService } from '../servicios-funerarios/servicio.service';
import { EstadoServicio, ServicioListItem } from '../servicios-funerarios/servicio.model';

const ESTADO_SERVICIO_LABEL: Record<EstadoServicio, string> = {
  EN_VELACION: 'En velación',
  CREMACION_PROGRAMADA: 'Cremación programada',
  INHUMADO: 'Inhumado',
};

type TipoServicioNuevo = '' | 'VELACION' | 'CREMACION' | 'INHUMACION';

const TIPO_SERVICIO_NUEVO_MAP: Record<Exclude<TipoServicioNuevo, ''>, { label: string; estado: EstadoServicio }> = {
  VELACION: { label: 'Velación', estado: 'EN_VELACION' },
  CREMACION: { label: 'Cremación', estado: 'CREMACION_PROGRAMADA' },
  INHUMACION: { label: 'Inhumación', estado: 'INHUMADO' },
};

const ESTADO_A_TIPO_SERVICIO: Record<EstadoServicio, Exclude<TipoServicioNuevo, ''>> = {
  EN_VELACION: 'VELACION',
  CREMACION_PROGRAMADA: 'CREMACION',
  INHUMADO: 'INHUMACION',
};

type FiltroServicio = 'todos' | EstadoServicio | 'SIN_SERVICIO';

const NOMBRE_PATTERN = /^\p{L}[\p{L} '.-]*$/u;
const DNI_PATTERN = /^\d{8,10}$/;
const TELEFONO_PATTERN = /^\d{7,15}$/;

function notFuture(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (!value) return null;
  const selected = new Date(value);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return selected > today ? { notFuture: true } : null;
}

function past(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (!value) return null;
  const selected = new Date(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return selected >= today ? { past: true } : null;
}

type ClienteMode = 'buscar' | 'nuevo';

@Component({
  selector: 'app-difuntos',
  imports: [ReactiveFormsModule, DatePipe, Modal, SearchBar, Pagination, SuccessModal],
  templateUrl: './difuntos.html',
  styleUrl: './difuntos.css',
})
export class Difuntos implements OnInit {
  difuntos: DifuntoListItem[] = [];
  clientes: ClienteListItem[] = [];
  servicios: ServicioListItem[] = [];

  loading = false;
  errorMsg = '';

  searchText = '';
  filterServicio: FiltroServicio = 'todos';
  page = 1;
  pageSize = 8;

  modalOpen = false;
  editingId: number | null = null;
  saving = false;
  formError = '';

  clienteMode: ClienteMode = 'buscar';
  clienteQuery = '';
  clienteDropdownOpen = false;
  selectedCliente: ClienteListItem | null = null;

  deletingItem: DifuntoListItem | null = null;

  successOpen = false;
  successMessage = '';

  form = new FormGroup({
    nombres: new FormControl('', [Validators.required, Validators.pattern(NOMBRE_PATTERN)]),
    apellidos: new FormControl('', [Validators.required, Validators.pattern(NOMBRE_PATTERN)]),
    dni: new FormControl('', [Validators.pattern(DNI_PATTERN)]),
    fechaNacimiento: new FormControl('', [past]),
    fechaDefuncion: new FormControl('', [Validators.required, notFuture]),
    lugarDefuncion: new FormControl(''),
    causaDefuncion: new FormControl(''),
    idCliente: new FormControl<number | null>(null),
    clienteNombres: new FormControl('', [Validators.pattern(NOMBRE_PATTERN)]),
    clienteApellidos: new FormControl('', [Validators.pattern(NOMBRE_PATTERN)]),
    clienteDni: new FormControl('', [Validators.pattern(DNI_PATTERN)]),
    clienteTelefono: new FormControl('', [Validators.pattern(TELEFONO_PATTERN)]),
    tipoServicio: new FormControl<TipoServicioNuevo>('', [Validators.required]),
  });

  constructor(
    private difuntosService: DifuntosService,
    private clienteService: ClienteService,
    private servicioService: ServicioService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo() {
    this.loading = true;
    this.errorMsg = '';

    forkJoin({
      difuntos: this.difuntosService.listar(),
      clientes: this.clienteService.listar(),
      servicios: this.servicioService.listar(),
    }).subscribe({
      next: ({ difuntos, clientes, servicios }) => {
        this.difuntos = difuntos.data;
        this.clientes = clientes.data;
        this.servicios = servicios.data;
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

  get filtered(): DifuntoListItem[] {
    const q = this.searchText.trim().toLowerCase();

    return this.difuntos.filter((d) => {
      const servicio = this.servicioDe(d.idDifunto);
      const estadoActual: FiltroServicio = servicio ? servicio.estado : 'SIN_SERVICIO';
      if (this.filterServicio !== 'todos' && estadoActual !== this.filterServicio) return false;
      if (!q) return true;
      const cliente = this.clienteDe(d.idCliente);
      const contacto = cliente ? `${cliente.nombres} ${cliente.apellidos}` : '';
      return `${d.nombres} ${d.apellidos} ${d.dni ?? ''} ${contacto}`.toLowerCase().includes(q);
    });
  }

  get paged(): DifuntoListItem[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filtered.slice(start, start + this.pageSize);
  }

  onSearchChange(value: string) {
    this.searchText = value;
    this.page = 1;
  }

  onFilterServicioChange(value: string) {
    this.filterServicio = value as FiltroServicio;
    this.page = 1;
  }

  onPageChange(page: number) {
    this.page = page;
  }

  clienteDe(idCliente: number): ClienteListItem | undefined {
    return this.clientes.find((c) => c.idCliente === idCliente);
  }

  servicioDe(idDifunto: number): ServicioListItem | undefined {
    return this.servicios.find((s) => s.idDifunto === idDifunto);
  }

  servicioLabel(idDifunto: number): string {
    const s = this.servicioDe(idDifunto);
    return s ? ESTADO_SERVICIO_LABEL[s.estado] : 'Sin servicio';
  }

  servicioClase(idDifunto: number): string {
    const s = this.servicioDe(idDifunto);
    return s ? s.estado.toLowerCase() : 'sin';
  }

  get filteredClientes(): ClienteListItem[] {
    const q = this.clienteQuery.trim().toLowerCase();
    if (!q) return this.clientes.slice(0, 8);
    return this.clientes
      .filter((c) => `${c.nombres} ${c.apellidos} ${c.dni}`.toLowerCase().includes(q))
      .slice(0, 8);
  }

  setClienteMode(mode: ClienteMode) {
    this.clienteMode = mode;
    this.formError = '';
  }

  onClienteQueryChange(value: string) {
    this.clienteQuery = value;
    this.clienteDropdownOpen = true;
    if (this.selectedCliente && value !== `${this.selectedCliente.nombres} ${this.selectedCliente.apellidos}`) {
      this.selectedCliente = null;
      this.form.controls.idCliente.setValue(null);
    }
  }

  selectCliente(cliente: ClienteListItem) {
    this.selectedCliente = cliente;
    this.clienteQuery = `${cliente.nombres} ${cliente.apellidos}`;
    this.form.controls.idCliente.setValue(cliente.idCliente);
    this.clienteDropdownOpen = false;
  }

  onClienteBlur() {
    setTimeout(() => (this.clienteDropdownOpen = false), 150);
  }

  openCreateModal() {
    this.editingId = null;
    this.formError = '';
    this.clienteMode = 'buscar';
    this.form.reset({
      nombres: '',
      apellidos: '',
      dni: '',
      fechaNacimiento: '',
      fechaDefuncion: '',
      lugarDefuncion: '',
      causaDefuncion: '',
      idCliente: null,
      clienteNombres: '',
      clienteApellidos: '',
      clienteDni: '',
      clienteTelefono: '',
      tipoServicio: '',
    });
    this.clienteQuery = '';
    this.selectedCliente = null;
    this.modalOpen = true;
  }

  openEditModal(item: DifuntoListItem) {
    this.formError = '';
    this.difuntosService.obtenerPorId(item.idDifunto).subscribe({
      next: (res) => {
        const d = res.data;
        this.editingId = d.idDifunto;
        this.clienteMode = 'buscar';
        const servicioActual = this.servicioDe(d.idDifunto);
        this.form.reset({
          nombres: d.nombres,
          apellidos: d.apellidos,
          dni: d.dni ?? '',
          fechaNacimiento: d.fechaNacimiento ?? '',
          fechaDefuncion: d.fechaDefuncion,
          lugarDefuncion: d.lugarDefuncion ?? '',
          causaDefuncion: d.causaDefuncion ?? '',
          idCliente: d.idCliente,
          clienteNombres: '',
          clienteApellidos: '',
          clienteDni: '',
          clienteTelefono: '',
          tipoServicio: servicioActual ? ESTADO_A_TIPO_SERVICIO[servicioActual.estado] : '',
        });

        const cliente = this.clienteDe(d.idCliente);
        this.selectedCliente = cliente ?? null;
        this.clienteQuery = cliente ? `${cliente.nombres} ${cliente.apellidos}` : `Cliente #${d.idCliente}`;
        this.modalOpen = true;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMsg = 'No se pudo cargar el registro seleccionado.';
        this.cdr.detectChanges();
      },
    });
  }

  closeModal() {
    this.modalOpen = false;
    this.clienteDropdownOpen = false;
  }

  private clienteSeccionInvalida(): boolean {
    if (this.clienteMode === 'buscar') {
      return this.form.controls.idCliente.value === null;
    }
    const c = this.form.controls;
    c.clienteNombres.setValidators([Validators.required, Validators.pattern(NOMBRE_PATTERN)]);
    c.clienteApellidos.setValidators([Validators.required, Validators.pattern(NOMBRE_PATTERN)]);
    c.clienteDni.setValidators([Validators.required, Validators.pattern(DNI_PATTERN)]);
    c.clienteNombres.updateValueAndValidity({ emitEvent: false });
    c.clienteApellidos.updateValueAndValidity({ emitEvent: false });
    c.clienteDni.updateValueAndValidity({ emitEvent: false });
    c.clienteNombres.markAsTouched();
    c.clienteApellidos.markAsTouched();
    c.clienteDni.markAsTouched();
    c.clienteTelefono.markAsTouched();
    return c.clienteNombres.invalid || c.clienteApellidos.invalid || c.clienteDni.invalid || c.clienteTelefono.invalid;
  }

  submit() {
    this.formError = '';

    const camposRequeridos = ['nombres', 'apellidos', 'dni', 'fechaNacimiento', 'fechaDefuncion', 'tipoServicio'];
    const difuntoInvalido = camposRequeridos.some((key) => this.form.get(key)!.invalid);

    if (difuntoInvalido) {
      this.form.markAllAsTouched();
      if (this.form.controls.tipoServicio.invalid) {
        this.formError = 'Selecciona el tipo de servicio funerario.';
      }
      return;
    }

    if (this.clienteSeccionInvalida()) {
      if (this.clienteMode === 'buscar') this.form.controls.idCliente.markAsTouched();
      return;
    }

    this.saving = true;

    if (this.clienteMode === 'nuevo') {
      const v = this.form.getRawValue();
      this.clienteService
        .crear({
          nombres: v.clienteNombres!.trim(),
          apellidos: v.clienteApellidos!.trim(),
          dni: v.clienteDni!.trim(),
          telefono: v.clienteTelefono ? v.clienteTelefono.trim() : null,
        })
        .subscribe({
          next: (res) => this.guardarDifunto(res.data.idCliente),
          error: (err) => this.onSaveError(err, 'No se pudo registrar el cliente.'),
        });
    } else {
      this.guardarDifunto(this.form.controls.idCliente.value!);
    }
  }

  private guardarDifunto(idCliente: number) {
    const v = this.form.getRawValue();
    const esNuevo = !this.editingId;
    const request: DifuntoRequest = {
      nombres: v.nombres!.trim(),
      apellidos: v.apellidos!.trim(),
      dni: v.dni ? v.dni.trim() : null,
      fechaNacimiento: v.fechaNacimiento || null,
      fechaDefuncion: v.fechaDefuncion!,
      lugarDefuncion: v.lugarDefuncion ? v.lugarDefuncion.trim() : null,
      causaDefuncion: v.causaDefuncion ? v.causaDefuncion.trim() : null,
      idCliente,
    };

    const op = esNuevo
      ? this.difuntosService.crear(request)
      : this.difuntosService.actualizar(this.editingId!, request);

    op.subscribe({
      next: (res) => {
        const idDifunto = res.data.idDifunto;
        const { label, estado } = TIPO_SERVICIO_NUEVO_MAP[v.tipoServicio as Exclude<TipoServicioNuevo, ''>];
        this.guardarServicio(idDifunto, label, estado, `${v.fechaDefuncion}T00:00:00`, esNuevo);
      },
      error: (err) => this.onSaveError(err, 'No se pudo guardar el registro.'),
    });
  }

  private guardarServicio(idDifunto: number, label: string, estado: EstadoServicio, fechaServicio: string, esNuevo: boolean) {
    const existente = this.servicioDe(idDifunto);

    if (!existente) {
      this.servicioService
        .crear({
          idDifunto,
          parentescoCliente: null,
          tipoServicio: label,
          fechaServicio,
          estado,
          descripcion: null,
          costoTotal: null,
        })
        .subscribe({
          next: () => this.finalizarGuardado(esNuevo),
          error: (err) => this.onSaveError(err, 'No se pudo asignar el servicio funerario.'),
        });
      return;
    }

    if (existente.estado === estado && existente.tipoServicio === label) {
      this.finalizarGuardado(esNuevo);
      return;
    }

    this.servicioService.obtenerPorId(existente.idServicio).subscribe({
      next: (detalle) => {
        this.servicioService
          .actualizar(existente.idServicio, {
            idDifunto,
            parentescoCliente: detalle.data.parentescoCliente,
            tipoServicio: label,
            fechaServicio: existente.fechaServicio,
            estado,
            descripcion: detalle.data.descripcion,
            costoTotal: existente.costoTotal,
          })
          .subscribe({
            next: () => this.finalizarGuardado(esNuevo),
            error: (err) => this.onSaveError(err, 'No se pudo actualizar el servicio funerario.'),
          });
      },
      error: (err) => this.onSaveError(err, 'No se pudo actualizar el servicio funerario.'),
    });
  }

  private finalizarGuardado(esNuevo: boolean) {
    this.saving = false;
    this.modalOpen = false;
    this.cargarTodo();
    this.successMessage = esNuevo ? 'Cliente y difunto registrados exitosamente.' : 'Registro actualizado exitosamente.';
    this.successOpen = true;
    this.cdr.detectChanges();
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

  confirmDelete(item: DifuntoListItem) {
    this.deletingItem = item;
  }

  cancelDelete() {
    this.deletingItem = null;
  }

  eliminar() {
    if (!this.deletingItem) return;
    const id = this.deletingItem.idDifunto;
    this.difuntosService.eliminar(id).subscribe({
      next: () => {
        this.deletingItem = null;
        this.cargarTodo();
        this.cdr.detectChanges();
      },
      error: () => {
        this.deletingItem = null;
        this.errorMsg = 'No se pudo eliminar el registro.';
        this.cdr.detectChanges();
      },
    });
  }
}
