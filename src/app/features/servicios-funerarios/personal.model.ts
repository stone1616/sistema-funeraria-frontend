export interface PersonalListItem {
  idPersonal: number;
  nombres: string;
  apellidos: string;
  dni: string | null;
  cargo: string | null;
}

export interface PersonalRequest {
  nombres: string;
  apellidos: string;
  dni: string | null;
  telefono: string | null;
  direccion: string | null;
  cargo: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
}
