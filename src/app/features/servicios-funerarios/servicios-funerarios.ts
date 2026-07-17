import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { map } from 'rxjs/operators';

import { Modal } from '../../shared/components/modal/modal';
import { SearchBar } from '../../shared/components/search-bar/search-bar';
import { SuccessModal } from '../../shared/components/success-modal/success-modal';

import { ServicioService } from './servicio.service';
import { ServicioListItem } from './servicio.model';
import { DifuntosService } from '../difuntos/difuntos.service';
import { DifuntoListItem } from '../difuntos/difuntos.model';
import { SalaService } from './sala.service';
import { SalaListItem } from './sala.model';
import { VehiculoService } from './vehiculo.service';
import { VehiculoListItem } from './vehiculo.model';
import { ReservaSalaService } from './reserva-sala.service';
import { sanitizeSpanishText } from './spanish-text.validator';
import { EstadoVelacion, ReservaSalaListItem } from './reserva-sala.model';
import { DestinoFinalService } from './destino-final.service';
import { DestinoFinalListItem, TipoDestino } from './destino-final.model';

type Tab = 'velaciones' | 'destino' | 'vehiculos';
type SalaMode = 'existente' | 'nueva';

@Component({
  selector: 'app-servicios-funerarios',
  imports: [ReactiveFormsModule, DatePipe, Modal, SearchBar, SuccessModal],
  templateUrl: './servicios-funerarios.html',
  styleUrl: './servicios-funerarios.css',
})
export class ServiciosFunerarios implements OnInit {
  activeTab: Tab = 'velaciones';

  servicios: ServicioListItem[] = [];
  difuntos: DifuntoListItem[] = [];
  salas: SalaListItem[] = [];
  vehiculos: VehiculoListItem[] = [];
  reservas: ReservaSalaListItem[] = [];
  destinos: DestinoFinalListItem[] = [];

  loading = false;
  errorMsg = '';
  searchText = '';
  filterValue = 'todos';

  saving = false;
  formError = '';
  formSubmitted = false;

  private readonly spanishTextValidator = (control: AbstractControl): ValidationErrors | null => {
    const value = `${control.value ?? ''}`.trim();
    if (!value) return null;
    return /^[\p{L}\p{M}\d\s'’\-]+$/u.test(value) ? null : { invalidSpanishText: true };
  };

  // --- Difunto picker (compartido entre modales, solo uno abierto a la vez) ---
  difuntoQuery = '';
  difuntoDropdownOpen = false;
  selectedDifunto: DifuntoListItem | null = null;

  // --- Velación ---
  velacionModalOpen = false;
  editingVelacionId: number | null = null;
  salaMode: SalaMode = 'existente';
  velacionForm = new FormGroup({
    idDifunto: new FormControl<number | null>(null, [Validators.required]),
    idSala: new FormControl<number | null>(null),
    salaNombre: new FormControl('', [Validators.required, this.spanishTextValidator]),
    salaCapacidad: new FormControl<number | null>(null),
    salaUbicacion: new FormControl('', [this.spanishTextValidator]),
    fechaInicio: new FormControl('', [Validators.required]),
    fechaFin: new FormControl(''),
    estado: new FormControl<EstadoVelacion>('RESERVADA', [Validators.required]),
  });

  // --- Destino final ---
  destinoModalOpen = false;
  editingDestinoId: number | null = null;
  destinoForm = new FormGroup({
    idDifunto: new FormControl<number | null>(null, [Validators.required]),
    tipo: new FormControl<TipoDestino>('INHUMACION', [Validators.required]),
    cementerioCrematorio: new FormControl('', [Validators.required, this.spanishTextValidator]),
    panteonLoteNicho: new FormControl('', [this.spanishTextValidator]),
    numeroUrna: new FormControl('', [this.spanishTextValidator]),
    fechaDestino: new FormControl(''),
    estado: new FormControl('PENDIENTE', [Validators.required]),
  });

  // --- Vehículo (catálogo) ---
  vehiculoModalOpen = false;
  editingVehiculoId: number | null = null;
  vehiculoForm = new FormGroup({
    placa: new FormControl('', [Validators.required, this.spanishTextValidator]),
    marca: new FormControl('', [this.spanishTextValidator]),
    modelo: new FormControl('', [this.spanishTextValidator]),
    capacidad: new FormControl<number | null>(null),
    estado: new FormControl('DISPONIBLE', [Validators.required]),
  });

  deletingVelacion: ReservaSalaListItem | null = null;
  deletingDestino: DestinoFinalListItem | null = null;

  successOpen = false;
  successMessage = '';

  constructor(
    private servicioService: ServicioService,
    private difuntosService: DifuntosService,
    private salaService: SalaService,
    private vehiculoService: VehiculoService,
    private reservaSalaService: ReservaSalaService,
    private destinoFinalService: DestinoFinalService,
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
      salas: this.salaService.listar(),
      vehiculos: this.vehiculoService.listar(),
      reservas: this.reservaSalaService.listar(),
      destinos: this.destinoFinalService.listar(),
    }).subscribe({
      next: (res) => {
        this.servicios = res.servicios.data;
        this.difuntos = res.difuntos.data;
        this.salas = res.salas.data;
        this.vehiculos = res.vehiculos.data;
        this.reservas = res.reservas.data;
        this.destinos = res.destinos.data;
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
    const invalidCharacters = /[^\p{L}\p{M}\d\s'’\-]/u;
    if (value && invalidCharacters.test(value)) {
      window.alert('Solo se permiten letras del español, números, espacios, apostrofes y guiones.');
      return;
    }

    this.searchText = value;
  }

  onFilterChange(value: string) {
    this.filterValue = value;
  }

  // --- Helpers de resolución ---
  difuntoDe(idDifunto: number): DifuntoListItem | undefined {
    return this.difuntos.find((d) => d.idDifunto === idDifunto);
  }

  servicioDe(idServicio: number): ServicioListItem | undefined {
    return this.servicios.find((s) => s.idServicio === idServicio);
  }

  difuntoDeServicio(idServicio: number): DifuntoListItem | undefined {
    const s = this.servicioDe(idServicio);
    return s ? this.difuntoDe(s.idDifunto) : undefined;
  }

  nombreDifuntoDeServicio(idServicio: number): string {
    const d = this.difuntoDeServicio(idServicio);
    return d ? `${d.nombres} ${d.apellidos}` : `Servicio #${idServicio}`;
  }

  salaDe(idSala: number): SalaListItem | undefined {
    return this.salas.find((s) => s.idSala === idSala);
  }

  // --- Listas filtradas por pestaña ---
  get velacionesFiltradas(): ReservaSalaListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.reservas.filter((r) => {
      if (this.filterValue !== 'todos' && r.estado !== this.filterValue) return false;
      if (!q) return true;
      const difunto = this.nombreDifuntoDeServicio(r.idServicio);
      const sala = this.salaDe(r.idSala)?.nombreSala ?? '';
      return `${difunto} ${sala}`.toLowerCase().includes(q);
    });
  }

  get destinosFiltrados(): DestinoFinalListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.destinos.filter((d) => {
      if (this.filterValue !== 'todos' && d.tipo !== this.filterValue) return false;
      if (!q) return true;
      const difunto = this.nombreDifuntoDeServicio(d.idServicio);
      return `${difunto} ${d.cementerioCrematorio ?? ''}`.toLowerCase().includes(q);
    });
  }

  get vehiculosFiltrados(): VehiculoListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.vehiculos.filter((v) => {
      if (this.filterValue !== 'todos' && v.estado !== this.filterValue) return false;
      if (!q) return true;
      return `${v.placa} ${v.marca ?? ''} ${v.modelo ?? ''}`.toLowerCase().includes(q);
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

  getFieldError(control: AbstractControl | null, requiredMessage: string): string {
    if (!control || (!control.touched && !control.dirty && !this.formSubmitted)) return '';
    if (control.hasError('required')) return requiredMessage;
    if (control.hasError('invalidSpanishText')) return 'Solo se permiten letras, números, espacios, apostrofes y guiones.';
    return '';
  }

  showFieldError(control: AbstractControl | null): boolean {
    return !!control && (control.invalid && (control.touched || control.dirty || this.formSubmitted));
  }

  refreshFieldValidation(control: AbstractControl | null): void {
    if (!control) return;
    control.markAsTouched();
    control.updateValueAndValidity({ emitEvent: false });
  }

  onDifuntoQueryChange(value: string) {
    this.difuntoQuery = value;
    this.difuntoDropdownOpen = true;
    if (this.selectedDifunto && value !== `${this.selectedDifunto.nombres} ${this.selectedDifunto.apellidos}`) {
      this.selectedDifunto = null;
      this.velacionForm.controls.idDifunto.setValue(null);
      this.destinoForm.controls.idDifunto.setValue(null);
    }
  }

  selectDifunto(difunto: DifuntoListItem) {
    this.selectedDifunto = difunto;
    this.difuntoQuery = `${difunto.nombres} ${difunto.apellidos}`;
    this.velacionForm.controls.idDifunto.setValue(difunto.idDifunto);
    this.destinoForm.controls.idDifunto.setValue(difunto.idDifunto);
    this.difuntoDropdownOpen = false;
  }

  onDifuntoBlur() {
    this.velacionForm.controls.idDifunto.markAsTouched();
    this.destinoForm.controls.idDifunto.markAsTouched();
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

  // --- Velación ---
  setSalaMode(mode: SalaMode) {
    this.salaMode = mode;
  }

  openCreateVelacion() {
    this.editingVelacionId = null;
    this.formError = '';
    this.formSubmitted = false;
    this.salaMode = 'existente';
    this.velacionForm.reset({
      idDifunto: null,
      idSala: null,
      salaNombre: '',
      salaCapacidad: null,
      salaUbicacion: '',
      fechaInicio: '',
      fechaFin: '',
      estado: 'RESERVADA',
    });
    this.difuntoQuery = '';
    this.selectedDifunto = null;
    this.velacionModalOpen = true;
  }

  openEditVelacion(item: ReservaSalaListItem) {
    this.formError = '';
    this.formSubmitted = false;
    this.editingVelacionId = item.idReserva;
    this.salaMode = 'existente';
    this.velacionForm.reset({
      idDifunto: null,
      idSala: item.idSala,
      salaNombre: '',
      salaCapacidad: null,
      salaUbicacion: '',
      fechaInicio: item.fechaInicio ? item.fechaInicio.slice(0, 16) : '',
      fechaFin: item.fechaFin ? item.fechaFin.slice(0, 16) : '',
      estado: item.estado,
    });

    const difunto = this.difuntoDeServicio(item.idServicio);
    this.selectedDifunto = difunto ?? null;
    this.difuntoQuery = difunto ? `${difunto.nombres} ${difunto.apellidos}` : this.nombreDifuntoDeServicio(item.idServicio);
    this.velacionForm.controls.idDifunto.setValue(difunto?.idDifunto ?? null);
    this.velacionModalOpen = true;
  }

  closeVelacionModal() {
    this.velacionModalOpen = false;
    this.difuntoDropdownOpen = false;
    this.formSubmitted = false;
  }

  submitVelacion() {
    this.formError = '';
    this.formSubmitted = true;

    const idDifuntoInvalido = this.velacionForm.controls.idDifunto.invalid;
    const fechaInvalida = this.velacionForm.controls.fechaInicio.invalid;
    const salaInvalida = this.salaMode === 'existente'
      ? this.velacionForm.controls.idSala.value === null
      : !this.velacionForm.controls.salaNombre.value || !this.velacionForm.controls.salaCapacidad.value;

    if (idDifuntoInvalido || fechaInvalida || salaInvalida) {
      this.velacionForm.markAllAsTouched();
      if (idDifuntoInvalido) this.formError = 'Selecciona un difunto.';
      else if (salaInvalida) this.formError = 'Selecciona o registra una sala.';
      else this.formError = 'La fecha de inicio es obligatoria.';
      return;
    }

    const v = this.velacionForm.getRawValue();
    this.saving = true;

    if (this.salaMode === 'nueva') {
      this.salaService
        .crear({
          nombreSala: sanitizeSpanishText(v.salaNombre || ''),
          capacidad: v.salaCapacidad!,
          ubicacion: sanitizeSpanishText(v.salaUbicacion || '') || null,
          estado: 'DISPONIBLE',
        })
        .subscribe({
          next: (res) => this.continuarVelacion(v.idDifunto!, res.data.idSala, v),
          error: (err) => this.onSaveError(err, 'No se pudo registrar la sala.'),
        });
    } else {
      this.continuarVelacion(v.idDifunto!, v.idSala!, v);
    }
  }

  private continuarVelacion(idDifunto: number, idSala: number, v: ReturnType<ServiciosFunerarios['velacionForm']['getRawValue']>) {
    this.obtenerOCrearServicio(idDifunto, 'Velación', v.fechaInicio).subscribe({
      next: (idServicio) => {
        const request = {
          idServicio,
          idSala,
          fechaInicio: v.fechaInicio!,
          fechaFin: v.fechaFin || null,
          estado: v.estado!,
        };
        const op = this.editingVelacionId
          ? this.reservaSalaService.actualizar(this.editingVelacionId, request)
          : this.reservaSalaService.crear(request);

        const esNuevo = !this.editingVelacionId;
        op.subscribe({
          next: () => {
            this.saving = false;
            this.velacionModalOpen = false;
            this.cargarTodo();
            this.successMessage = esNuevo ? 'Velación registrada exitosamente.' : 'Velación actualizada exitosamente.';
            this.successOpen = true;
            this.cdr.detectChanges();
          },
          error: (err) => this.onSaveError(err, 'No se pudo guardar la velación.'),
        });
      },
      error: (err) => this.onSaveError(err, 'No se pudo registrar el servicio del difunto.'),
    });
  }

  confirmDeleteVelacion(item: ReservaSalaListItem) {
    this.deletingVelacion = item;
  }

  cancelDeleteVelacion() {
    this.deletingVelacion = null;
  }

  eliminarVelacion() {
    if (!this.deletingVelacion) return;
    this.reservaSalaService.eliminar(this.deletingVelacion.idReserva).subscribe({
      next: () => {
        this.deletingVelacion = null;
        this.cargarTodo();
        this.cdr.detectChanges();
      },
      error: () => {
        this.deletingVelacion = null;
        this.errorMsg = 'No se pudo eliminar la velación.';
        this.cdr.detectChanges();
      },
    });
  }

  // --- Destino final ---
  openCreateDestino() {
    this.editingDestinoId = null;
    this.formError = '';
    this.formSubmitted = false;
    this.destinoForm.reset({
      idDifunto: null,
      tipo: 'INHUMACION',
      cementerioCrematorio: '',
      panteonLoteNicho: '',
      numeroUrna: '',
      fechaDestino: '',
      estado: 'PENDIENTE',
    });
    this.difuntoQuery = '';
    this.selectedDifunto = null;
    this.destinoModalOpen = true;
  }

  openEditDestino(item: DestinoFinalListItem) {
    this.formError = '';
    this.formSubmitted = false;
    this.destinoFinalService.obtenerPorId(item.idDestino).subscribe({
      next: (res) => {
        const d: any = res.data;
        this.editingDestinoId = d.idDestino;
        this.destinoForm.reset({
          idDifunto: null,
          tipo: d.tipo,
          cementerioCrematorio: d.cementerioCrematorio ?? '',
          panteonLoteNicho: d.panteonLoteNicho ?? '',
          numeroUrna: d.numeroUrna ?? '',
          fechaDestino: d.fechaDestino ? d.fechaDestino.slice(0, 16) : '',
          estado: d.estado,
        });

        const difunto = this.difuntoDeServicio(d.idServicio);
        this.selectedDifunto = difunto ?? null;
        this.difuntoQuery = difunto ? `${difunto.nombres} ${difunto.apellidos}` : this.nombreDifuntoDeServicio(d.idServicio);
        this.destinoForm.controls.idDifunto.setValue(difunto?.idDifunto ?? null);
        this.destinoModalOpen = true;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMsg = 'No se pudo cargar el registro seleccionado.';
        this.cdr.detectChanges();
      },
    });
  }

  closeDestinoModal() {
    this.destinoModalOpen = false;
    this.difuntoDropdownOpen = false;
    this.formSubmitted = false;
  }

  submitDestino() {
    this.formError = '';
    this.formSubmitted = true;

    if (this.destinoForm.invalid) {
      this.destinoForm.markAllAsTouched();
      if (this.destinoForm.controls.idDifunto.invalid) this.formError = 'Selecciona un difunto.';
      return;
    }

    const v = this.destinoForm.getRawValue();
    this.saving = true;

    this.obtenerOCrearServicio(v.idDifunto!, v.tipo === 'CREMACION' ? 'Cremación' : 'Inhumación', v.fechaDestino).subscribe({
      next: (idServicio) => {
        const request = {
          idServicio,
          tipo: v.tipo!,
          cementerioCrematorio: sanitizeSpanishText(v.cementerioCrematorio || '') || null,
          panteonLoteNicho: sanitizeSpanishText(v.panteonLoteNicho || '') || null,
          numeroUrna: sanitizeSpanishText(v.numeroUrna || '') || null,
          fechaDestino: v.fechaDestino || null,
          estado: v.estado!,
        };
        const op = this.editingDestinoId
          ? this.destinoFinalService.actualizar(this.editingDestinoId, request)
          : this.destinoFinalService.crear(request);

        const esNuevo = !this.editingDestinoId;
        op.subscribe({
          next: () => {
            this.saving = false;
            this.destinoModalOpen = false;
            this.cargarTodo();
            this.successMessage = esNuevo ? 'Destino final registrado exitosamente.' : 'Destino final actualizado exitosamente.';
            this.successOpen = true;
            this.cdr.detectChanges();
          },
          error: (err) => this.onSaveError(err, 'No se pudo guardar el destino final.'),
        });
      },
      error: (err) => this.onSaveError(err, 'No se pudo registrar el servicio del difunto.'),
    });
  }

  confirmDeleteDestino(item: DestinoFinalListItem) {
    this.deletingDestino = item;
  }

  cancelDeleteDestino() {
    this.deletingDestino = null;
  }

  eliminarDestino() {
    if (!this.deletingDestino) return;
    this.destinoFinalService.eliminar(this.deletingDestino.idDestino).subscribe({
      next: () => {
        this.deletingDestino = null;
        this.cargarTodo();
        this.cdr.detectChanges();
      },
      error: () => {
        this.deletingDestino = null;
        this.errorMsg = 'No se pudo eliminar el destino final.';
        this.cdr.detectChanges();
      },
    });
  }

  // --- Vehículo (catálogo) ---
  openCreateVehiculo() {
    this.editingVehiculoId = null;
    this.formError = '';
    this.formSubmitted = false;
    this.vehiculoForm.reset({
      placa: '',
      marca: '',
      modelo: '',
      capacidad: null,
      estado: 'DISPONIBLE',
    });
    this.vehiculoModalOpen = true;
  }

  openEditVehiculo(item: VehiculoListItem) {
    this.formError = '';
    this.formSubmitted = false;
    this.editingVehiculoId = item.idVehiculo;
    this.vehiculoForm.reset({
      placa: item.placa,
      marca: item.marca ?? '',
      modelo: item.modelo ?? '',
      capacidad: item.capacidad,
      estado: item.estado,
    });
    this.vehiculoModalOpen = true;
  }

  closeVehiculoModal() {
    this.vehiculoModalOpen = false;
    this.formSubmitted = false;
  }

  submitVehiculo() {
    this.formError = '';
    this.formSubmitted = true;

    if (this.vehiculoForm.invalid) {
      this.vehiculoForm.markAllAsTouched();
      return;
    }

    const v = this.vehiculoForm.getRawValue();
    const request = {
      placa: sanitizeSpanishText(v.placa || ''),
      marca: sanitizeSpanishText(v.marca || '') || null,
      modelo: sanitizeSpanishText(v.modelo || '') || null,
      capacidad: v.capacidad,
      estado: v.estado!,
    };

    this.saving = true;
    const esNuevo = !this.editingVehiculoId;
    const op = this.editingVehiculoId
      ? this.vehiculoService.actualizar(this.editingVehiculoId, request)
      : this.vehiculoService.crear(request);

    op.subscribe({
      next: () => {
        this.saving = false;
        this.vehiculoModalOpen = false;
        this.cargarTodo();
        this.successMessage = esNuevo ? 'Vehículo registrado exitosamente.' : 'Vehículo actualizado exitosamente.';
        this.successOpen = true;
        this.cdr.detectChanges();
      },
      error: (err) => this.onSaveError(err, 'No se pudo guardar el vehículo.'),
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
