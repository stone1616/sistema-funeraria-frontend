import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin } from 'rxjs';

import { Modal } from '../../shared/components/modal/modal';
import { SearchBar } from '../../shared/components/search-bar/search-bar';
import { SuccessModal } from '../../shared/components/success-modal/success-modal';

import { ProductoService } from './producto.service';
import { ProductoListItem } from './producto.model';
import { MovimientoService } from './movimiento.service';
import { MovimientoListItem, TipoMovimiento } from './movimiento.model';
import { DifuntosService } from '../difuntos/difuntos.service';
import { DifuntoListItem } from '../difuntos/difuntos.model';
import { PersonalService } from '../servicios-funerarios/personal.service';
import { PersonalListItem } from '../servicios-funerarios/personal.model';

type Tab = 'productos' | 'movimientos';

const STOCK_BAJO_UMBRAL = 5;

@Component({
  selector: 'app-inventario',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe, Modal, SearchBar, SuccessModal],
  templateUrl: './inventario.html',
  styleUrl: './inventario.css',
})
export class Inventario implements OnInit {
  activeTab: Tab = 'productos';

  productos: ProductoListItem[] = [];
  movimientos: MovimientoListItem[] = [];
  difuntos: DifuntoListItem[] = [];
  personal: PersonalListItem[] = [];

  loading = false;
  errorMsg = '';
  searchText = '';
  filterValue = 'todos';

  saving = false;
  formError = '';

  successOpen = false;
  successMessage = '';

  // --- Producto ---
  productoModalOpen = false;
  editingProductoId: number | null = null;
  productoForm = new FormGroup({
    nombre: new FormControl('', [Validators.required]),
    categoria: new FormControl('ATAUDES', [Validators.required]),
    material: new FormControl(''),
    color: new FormControl(''),
    precio: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    stock: new FormControl<number | null>(0, [Validators.required, Validators.min(0)]),
    estado: new FormControl('DISPONIBLE', [Validators.required]),
  });

  deletingProducto: ProductoListItem | null = null;

  // --- Movimiento ---
  movimientoModalOpen = false;
  difuntoQuery = '';
  difuntoDropdownOpen = false;
  selectedDifunto: DifuntoListItem | null = null;

  movimientoForm = new FormGroup({
    idProducto: new FormControl<number | null>(null, [Validators.required]),
    tipoMovimiento: new FormControl<TipoMovimiento>('SALIDA', [Validators.required]),
    cantidad: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    fecha: new FormControl(''),
    idDifunto: new FormControl<number | null>(null),
    proveedor: new FormControl(''),
    idPersonal: new FormControl<number | null>(null),
  });

  constructor(
    private productoService: ProductoService,
    private movimientoService: MovimientoService,
    private difuntosService: DifuntosService,
    private personalService: PersonalService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo() {
    this.loading = true;
    this.errorMsg = '';

    forkJoin({
      productos: this.productoService.listar(),
      movimientos: this.movimientoService.listar(),
      difuntos: this.difuntosService.listar(),
      personal: this.personalService.listar(),
    }).subscribe({
      next: (res) => {
        this.productos = res.productos.data;
        this.movimientos = res.movimientos.data;
        this.difuntos = res.difuntos.data;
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
    this.filterValue = 'todos';
  }

  onSearchChange(value: string) {
    this.searchText = value;
  }

  onFilterChange(value: string) {
    this.filterValue = value;
  }

  // --- Resumen ---
  get productosActivos(): number {
    return this.productos.length;
  }

  get unidadesEnStock(): number {
    return this.productos.reduce((sum, p) => sum + (p.stock || 0), 0);
  }

  get productosStockBajo(): number {
    return this.productos.filter((p) => p.stock > 0 && p.stock <= STOCK_BAJO_UMBRAL).length;
  }

  get productosAgotados(): number {
    return this.productos.filter((p) => p.stock === 0).length;
  }

  estadoStock(stock: number): 'ok' | 'low' | 'out' {
    if (stock === 0) return 'out';
    if (stock <= STOCK_BAJO_UMBRAL) return 'low';
    return 'ok';
  }

  // --- Helpers ---
  productoDe(idProducto: number): ProductoListItem | undefined {
    return this.productos.find((p) => p.idProducto === idProducto);
  }

  difuntoDeServicio(idServicio: number | null): DifuntoListItem | undefined {
    if (!idServicio) return undefined;
    return this.difuntos.find((d) => d.idDifunto === idServicio);
  }

  personalDe(idPersonal: number | null): PersonalListItem | undefined {
    if (!idPersonal) return undefined;
    return this.personal.find((p) => p.idPersonal === idPersonal);
  }

  // --- Listas filtradas ---
  get productosFiltrados(): ProductoListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.productos.filter((p) => {
      if (this.filterValue !== 'todos' && p.categoria !== this.filterValue) return false;
      if (!q) return true;
      return p.nombre.toLowerCase().includes(q);
    });
  }

  get movimientosFiltrados(): MovimientoListItem[] {
    const q = this.searchText.trim().toLowerCase();
    return this.movimientos.filter((m) => {
      if (this.filterValue !== 'todos' && m.tipoMovimiento !== this.filterValue) return false;
      if (!q) return true;
      const producto = this.productoDe(m.idProducto)?.nombre ?? '';
      const difunto = this.difuntoDeServicio(m.idServicio);
      const referencia = difunto ? `${difunto.nombres} ${difunto.apellidos}` : (m.proveedor ?? '');
      return `${producto} ${referencia}`.toLowerCase().includes(q);
    });
  }

  // --- Producto CRUD ---
  openCreateProducto() {
    this.editingProductoId = null;
    this.formError = '';
    this.productoForm.reset({ nombre: '', categoria: 'ATAUDES', material: '', color: '', precio: null, stock: 0, estado: 'DISPONIBLE' });
    this.productoModalOpen = true;
  }

  openEditProducto(item: ProductoListItem) {
    this.formError = '';
    this.editingProductoId = item.idProducto;
    this.productoForm.reset({
      nombre: item.nombre,
      categoria: item.categoria,
      material: '',
      color: '',
      precio: item.precio,
      stock: item.stock,
      estado: item.estado,
    });
    this.productoModalOpen = true;
  }

  closeProductoModal() {
    this.productoModalOpen = false;
  }

  submitProducto() {
    this.formError = '';

    if (this.productoForm.invalid) {
      this.productoForm.markAllAsTouched();
      return;
    }

    const v = this.productoForm.getRawValue();
    const request = {
      nombre: v.nombre!.trim(),
      categoria: v.categoria!,
      material: v.material ? v.material.trim() : null,
      color: v.color ? v.color.trim() : null,
      precio: v.precio!,
      stock: v.stock!,
      estado: v.estado!,
    };

    this.saving = true;
    const esNuevo = !this.editingProductoId;
    const op = this.editingProductoId
      ? this.productoService.actualizar(this.editingProductoId, request)
      : this.productoService.crear(request);

    op.subscribe({
      next: () => {
        this.saving = false;
        this.productoModalOpen = false;
        this.cargarTodo();
        this.successMessage = esNuevo ? 'Producto registrado exitosamente.' : 'Producto actualizado exitosamente.';
        this.successOpen = true;
        this.cdr.detectChanges();
      },
      error: (err) => this.onSaveError(err, 'No se pudo guardar el producto.'),
    });
  }

  confirmDeleteProducto(item: ProductoListItem) {
    this.deletingProducto = item;
  }

  cancelDeleteProducto() {
    this.deletingProducto = null;
  }

  eliminarProducto() {
    if (!this.deletingProducto) return;
    this.productoService.eliminar(this.deletingProducto.idProducto).subscribe({
      next: () => {
        this.deletingProducto = null;
        this.cargarTodo();
        this.cdr.detectChanges();
      },
      error: () => {
        this.deletingProducto = null;
        this.errorMsg = 'No se pudo eliminar el producto.';
        this.cdr.detectChanges();
      },
    });
  }

  // --- Difunto picker (para movimientos de salida) ---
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
      this.movimientoForm.controls.idDifunto.setValue(null);
    }
  }

  selectDifunto(difunto: DifuntoListItem) {
    this.selectedDifunto = difunto;
    this.difuntoQuery = `${difunto.nombres} ${difunto.apellidos}`;
    this.movimientoForm.controls.idDifunto.setValue(difunto.idDifunto);
    this.difuntoDropdownOpen = false;
  }

  onDifuntoBlur() {
    setTimeout(() => (this.difuntoDropdownOpen = false), 150);
  }

  // --- Movimiento ---
  openCreateMovimiento() {
    this.formError = '';
    this.movimientoForm.reset({
      idProducto: null,
      tipoMovimiento: 'SALIDA',
      cantidad: null,
      fecha: '',
      idDifunto: null,
      proveedor: '',
      idPersonal: null,
    });
    this.difuntoQuery = '';
    this.selectedDifunto = null;
    this.movimientoModalOpen = true;
  }

  closeMovimientoModal() {
    this.movimientoModalOpen = false;
    this.difuntoDropdownOpen = false;
  }

  submitMovimiento() {
    this.formError = '';

    const base = ['idProducto', 'tipoMovimiento', 'cantidad'].some((k) => this.movimientoForm.get(k)!.invalid);
    if (base) {
      this.movimientoForm.markAllAsTouched();
      return;
    }

    const v = this.movimientoForm.getRawValue();
    const request = {
      idProducto: v.idProducto!,
      tipoMovimiento: v.tipoMovimiento!,
      cantidad: v.cantidad!,
      fecha: v.fecha || null,
      idServicio: v.tipoMovimiento === 'SALIDA' ? v.idDifunto : null,
      idPersonal: v.idPersonal,
      proveedor: v.tipoMovimiento === 'ENTRADA' && v.proveedor ? v.proveedor.trim() : null,
    };

    this.saving = true;
    this.movimientoService.crear(request).subscribe({
      next: () => {
        this.saving = false;
        this.movimientoModalOpen = false;
        this.cargarTodo();
        this.successMessage = 'Movimiento registrado exitosamente.';
        this.successOpen = true;
        this.cdr.detectChanges();
      },
      error: (err) => this.onSaveError(err, 'No se pudo registrar el movimiento.'),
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
