import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { forkJoin, Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';

import { Modal } from '../../shared/components/modal/modal';
import { SearchBar } from '../../shared/components/search-bar/search-bar';
import { SuccessModal } from '../../shared/components/success-modal/success-modal';

import { UsuarioService } from './usuario.service';
import { RolUsuario, UsuarioListItem } from './usuario.model';
import { PersonalService } from '../servicios-funerarios/personal.service';
import { PersonalListItem } from '../servicios-funerarios/personal.model';
import { ConfiguracionGeneralService } from './configuracion-general.service';
import { PlantillaDocumento } from './configuracion-general.model';

type Tab = 'usuarios' | 'general';
type PersonalMode = 'buscar' | 'nuevo';
type FiltroRol = 'todos' | RolUsuario;
type ListaPersonalizable = 'causas' | 'tipos';

const NOMBRE_PATTERN = /^\p{L}[\p{L} '.-]*$/u;
const DNI_PATTERN = /^\d{8,10}$/;
const TELEFONO_PATTERN = /^\d{7,15}$/;

const ROL_LABEL: Record<RolUsuario, string> = {
  ADMIN: 'Administrador',
  ASESOR: 'Asesor',
  COORDINADOR: 'Coordinador',
};

@Component({
  selector: 'app-configuracion',
  imports: [ReactiveFormsModule, FormsModule, DatePipe, Modal, SearchBar, SuccessModal],
  templateUrl: './configuracion.html',
  styleUrl: './configuracion.css',
})
export class Configuracion implements OnInit {
  activeTab: Tab = 'usuarios';
  readonly rolLabel = ROL_LABEL;

  usuarios: UsuarioListItem[] = [];
  personal: PersonalListItem[] = [];

  loading = false;
  errorMsg = '';
  searchText = '';
  filterRol: FiltroRol = 'todos';

  modalOpen = false;
  editingId: number | null = null;
  saving = false;
  formError = '';

  personalMode: PersonalMode = 'buscar';
  personalQuery = '';
  personalDropdownOpen = false;
  selectedPersonal: PersonalListItem | null = null;

  cambiandoEstado: UsuarioListItem | null = null;

  successOpen = false;
  successMessage = '';

  // --- Configuración General ---
  generalForm = new FormGroup({
    razonSocial: new FormControl('', [Validators.required]),
    ruc: new FormControl('', [Validators.required]),
    telefono: new FormControl(''),
    direccion: new FormControl(''),
  });

  plantillas: PlantillaDocumento[] = [];
  causasDefuncion: string[] = [];
  tiposServicio: string[] = [];

  addingList: ListaPersonalizable | null = null;
  newListValue = '';

  plantillaModalOpen = false;
  editingPlantilla: PlantillaDocumento | null = null;
  plantillaForm = new FormGroup({
    nombre: new FormControl('', [Validators.required]),
    contenido: new FormControl(''),
  });

  form = new FormGroup({
    idPersonal: new FormControl<number | null>(null, [Validators.required]),
    personalNombres: new FormControl('', [Validators.pattern(NOMBRE_PATTERN)]),
    personalApellidos: new FormControl('', [Validators.pattern(NOMBRE_PATTERN)]),
    personalDni: new FormControl('', [Validators.pattern(DNI_PATTERN)]),
    personalTelefono: new FormControl('', [Validators.pattern(TELEFONO_PATTERN)]),
    personalCargo: new FormControl(''),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.minLength(6)]),
    rol: new FormControl<RolUsuario>('ASESOR', [Validators.required]),
  });

  constructor(
    private usuarioService: UsuarioService,
    private personalService: PersonalService,
    private configuracionGeneralService: ConfiguracionGeneralService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarTodo();
    this.cargarConfiguracionGeneral();
  }

  cargarTodo() {
    this.loading = true;
    this.errorMsg = '';

    forkJoin({
      usuarios: this.usuarioService.listar(),
      personal: this.personalService.listar(),
    }).subscribe({
      next: (res) => {
        this.usuarios = res.usuarios.data;
        this.personal = res.personal.data;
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
    this.filterRol = 'todos';
  }

  onSearchChange(value: string) {
    this.searchText = value;
  }

  onFilterChange(value: string) {
    this.filterRol = value as FiltroRol;
  }

  get usuariosFiltrados(): UsuarioListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.usuarios.filter((u) => {
      if (this.filterRol !== 'todos' && u.rol !== this.filterRol) return false;
      if (!q) return true;
      const nombre = `${u.nombres ?? ''} ${u.apellidos ?? ''} ${u.email}`.toLowerCase();
      return nombre.includes(q);
    });
  }

  iniciales(u: UsuarioListItem): string {
    const n = (u.nombres ?? '').trim().charAt(0);
    const a = (u.apellidos ?? '').trim().charAt(0);
    return `${n}${a}`.toUpperCase() || '?';
  }

  // --- Personal picker ---
  get filteredPersonal(): PersonalListItem[] {
    const q = this.personalQuery.trim().toLowerCase();
    const yaTienenUsuario = new Set(this.usuarios.map((u) => u.idPersonal));
    const disponibles = this.personal.filter(
      (p) => !yaTienenUsuario.has(p.idPersonal) || p.idPersonal === this.selectedPersonal?.idPersonal,
    );
    if (!q) return disponibles.slice(0, 8);
    return disponibles
      .filter((p) => `${p.nombres} ${p.apellidos} ${p.dni ?? ''}`.toLowerCase().includes(q))
      .slice(0, 8);
  }

  setPersonalMode(mode: PersonalMode) {
    this.personalMode = mode;
    this.formError = '';
  }

  onPersonalQueryChange(value: string) {
    this.personalQuery = value;
    this.personalDropdownOpen = true;
    if (this.selectedPersonal && value !== `${this.selectedPersonal.nombres} ${this.selectedPersonal.apellidos}`) {
      this.selectedPersonal = null;
      this.form.controls.idPersonal.setValue(null);
    }
  }

  selectPersonal(p: PersonalListItem) {
    this.selectedPersonal = p;
    this.personalQuery = `${p.nombres} ${p.apellidos}`;
    this.form.controls.idPersonal.setValue(p.idPersonal);
    this.personalDropdownOpen = false;
  }

  onPersonalBlur() {
    setTimeout(() => (this.personalDropdownOpen = false), 150);
  }

  // --- CRUD Usuario ---
  openCreate() {
    this.editingId = null;
    this.formError = '';
    this.personalMode = 'buscar';
    this.personalQuery = '';
    this.selectedPersonal = null;
    this.form.reset({
      idPersonal: null,
      personalNombres: '',
      personalApellidos: '',
      personalDni: '',
      personalTelefono: '',
      personalCargo: '',
      email: '',
      password: '',
      rol: 'ASESOR',
    });
    this.form.controls.password.setValidators([Validators.required, Validators.minLength(6)]);
    this.form.controls.password.updateValueAndValidity();
    this.modalOpen = true;
  }

  openEdit(item: UsuarioListItem) {
    this.editingId = item.idUsuario;
    this.formError = '';
    this.personalMode = 'buscar';
    const p = this.personal.find((x) => x.idPersonal === item.idPersonal) ?? null;
    this.selectedPersonal = p;
    this.personalQuery = p ? `${p.nombres} ${p.apellidos}` : `Personal #${item.idPersonal}`;
    this.form.reset({
      idPersonal: item.idPersonal,
      personalNombres: '',
      personalApellidos: '',
      personalDni: '',
      personalTelefono: '',
      personalCargo: '',
      email: item.email,
      password: '',
      rol: item.rol,
    });
    this.form.controls.password.clearValidators();
    this.form.controls.password.updateValueAndValidity();
    this.modalOpen = true;
  }

  closeModal() {
    this.modalOpen = false;
    this.personalDropdownOpen = false;
  }

  private obtenerIdPersonal(): Observable<number> {
    if (this.personalMode === 'buscar') {
      return of(this.form.controls.idPersonal.value!);
    }

    const v = this.form.getRawValue();
    const request = {
      nombres: v.personalNombres!.trim(),
      apellidos: v.personalApellidos!.trim(),
      dni: v.personalDni ? v.personalDni.trim() : null,
      telefono: v.personalTelefono ? v.personalTelefono.trim() : null,
      direccion: null,
      cargo: v.personalCargo ? v.personalCargo.trim() : 'Empleado',
    };
    return this.personalService.crear(request).pipe(map((res) => res.data.idPersonal));
  }

  submit() {
    this.formError = '';

    if (this.personalMode === 'buscar') {
      this.form.controls.idPersonal.markAsTouched();
      if (!this.form.controls.idPersonal.value) {
        this.formError = 'Selecciona un empleado registrado.';
        return;
      }
    } else {
      const camposNuevo = ['personalNombres', 'personalApellidos', 'personalCargo'];
      const invalido = camposNuevo.some((k) => !this.form.get(k)!.value || this.form.get(k)!.invalid);
      if (invalido) {
        camposNuevo.forEach((k) => this.form.get(k)!.markAsTouched());
        this.formError = 'Completa nombres, apellidos y cargo del nuevo empleado.';
        return;
      }
    }

    const camposUsuario = ['email', 'rol'];
    if (!this.editingId) camposUsuario.push('password');
    const baseInvalido = camposUsuario.some((k) => this.form.get(k)!.invalid);
    if (baseInvalido) {
      camposUsuario.forEach((k) => this.form.get(k)!.markAsTouched());
      return;
    }

    this.saving = true;
    const esNuevo = !this.editingId;

    this.obtenerIdPersonal().subscribe({
      next: (idPersonal) => {
        const v = this.form.getRawValue();
        const op = this.editingId
          ? this.usuarioService.actualizar(this.editingId, { idPersonal, email: v.email!.trim(), rol: v.rol! })
          : this.usuarioService.crear({ idPersonal, email: v.email!.trim(), password: v.password!, rol: v.rol! });

        op.subscribe({
          next: () => {
            this.saving = false;
            this.modalOpen = false;
            this.successMessage = esNuevo ? 'Usuario registrado exitosamente.' : 'Usuario actualizado exitosamente.';
            this.successOpen = true;
            this.cargarTodo();
            this.cdr.detectChanges();
          },
          error: (err) => this.onSubmitError(err),
        });
      },
      error: (err) => this.onSubmitError(err),
    });
  }

  private onSubmitError(err: any) {
    this.saving = false;
    const data = err.error?.data;
    if (data && typeof data === 'object') {
      this.formError = Object.values(data).join(' ');
    } else {
      this.formError = err.error?.message || 'No se pudo guardar el usuario.';
    }
    this.cdr.detectChanges();
  }

  // --- Activar / desactivar ---
  confirmCambiarEstado(item: UsuarioListItem) {
    this.cambiandoEstado = item;
  }

  cancelCambiarEstado() {
    this.cambiandoEstado = null;
  }

  aplicarCambioEstado() {
    if (!this.cambiandoEstado) return;
    const nuevoEstado = !this.cambiandoEstado.estado;
    this.usuarioService.cambiarEstado(this.cambiandoEstado.idUsuario, nuevoEstado).subscribe({
      next: () => {
        this.cambiandoEstado = null;
        this.cargarTodo();
        this.cdr.detectChanges();
      },
      error: () => {
        this.cambiandoEstado = null;
        this.errorMsg = 'No se pudo actualizar el estado del usuario.';
        this.cdr.detectChanges();
      },
    });
  }

  // --- Configuración General ---
  cargarConfiguracionGeneral() {
    const config = this.configuracionGeneralService.obtener();
    this.generalForm.setValue(config.datosFuneraria);
    this.plantillas = config.plantillas;
    this.causasDefuncion = config.causasDefuncion;
    this.tiposServicio = config.tiposServicio;
  }

  guardarConfiguracionGeneral() {
    if (this.generalForm.invalid) {
      this.generalForm.markAllAsTouched();
      return;
    }
    this.configuracionGeneralService.guardar({
      datosFuneraria: this.generalForm.getRawValue() as any,
      plantillas: this.plantillas,
      causasDefuncion: this.causasDefuncion,
      tiposServicio: this.tiposServicio,
    });
    this.successMessage = 'Configuración guardada exitosamente.';
    this.successOpen = true;
  }

  // --- Plantillas de documentos ---
  openEditPlantilla(plantilla: PlantillaDocumento) {
    this.editingPlantilla = plantilla;
    this.plantillaForm.setValue({ nombre: plantilla.nombre, contenido: plantilla.contenido });
    this.plantillaModalOpen = true;
  }

  closePlantillaModal() {
    this.plantillaModalOpen = false;
    this.editingPlantilla = null;
  }

  guardarPlantilla() {
    if (this.plantillaForm.invalid || !this.editingPlantilla) {
      this.plantillaForm.markAllAsTouched();
      return;
    }
    const { nombre, contenido } = this.plantillaForm.getRawValue();
    const id = this.editingPlantilla.id;
    this.plantillas = this.plantillas.map((p) =>
      p.id === id
        ? { ...p, nombre: nombre!.trim(), contenido: contenido ?? '', ultimaEdicion: new Date().toISOString().slice(0, 10) }
        : p,
    );
    this.closePlantillaModal();
  }

  // --- Listas personalizables ---
  startAddingList(lista: ListaPersonalizable) {
    this.addingList = lista;
    this.newListValue = '';
  }

  cancelAddingList() {
    this.addingList = null;
    this.newListValue = '';
  }

  confirmAddingList() {
    const valor = this.newListValue.trim();
    if (!valor || !this.addingList) {
      this.cancelAddingList();
      return;
    }
    const target = this.addingList === 'causas' ? this.causasDefuncion : this.tiposServicio;
    if (!target.some((v) => v.toLowerCase() === valor.toLowerCase())) {
      target.push(valor);
    }
    this.cancelAddingList();
  }

  removeFromList(lista: ListaPersonalizable, valor: string) {
    if (lista === 'causas') {
      this.causasDefuncion = this.causasDefuncion.filter((v) => v !== valor);
    } else {
      this.tiposServicio = this.tiposServicio.filter((v) => v !== valor);
    }
  }
}
