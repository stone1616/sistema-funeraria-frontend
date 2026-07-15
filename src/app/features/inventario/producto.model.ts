export interface ProductoListItem {
  idProducto: number;
  nombre: string;
  categoria: string;
  precio: number;
  stock: number;
  estado: string;
}

export interface ProductoRequest {
  nombre: string;
  categoria: string;
  material: string | null;
  color: string | null;
  precio: number;
  stock: number;
  estado: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
