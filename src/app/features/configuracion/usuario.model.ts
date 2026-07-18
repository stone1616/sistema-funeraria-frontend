export type RolUsuario = 'ADMIN' | 'ASESOR' | 'COORDINADOR';

export interface UsuarioListItem {
  idUsuario: number;
  idPersonal: number;
  nombres: string | null;
  apellidos: string | null;
  cargo: string | null;
  email: string;
  rol: RolUsuario;
  estado: boolean;
  fechaCreacion: string;
}

export interface UsuarioCreateRequest {
  idPersonal: number;
  email: string;
  password: string;
  rol: RolUsuario;
}

export interface UsuarioUpdateRequest {
  idPersonal: number;
  email: string;
  rol: RolUsuario;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
