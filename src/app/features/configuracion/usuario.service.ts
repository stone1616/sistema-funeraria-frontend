import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ApiResponse,
  UsuarioCreateRequest,
  UsuarioListItem,
  UsuarioUpdateRequest,
} from './usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly url = `${environment.apiUrl}/api/usuario`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<UsuarioListItem[]>> {
    return this.http.get<ApiResponse<UsuarioListItem[]>>(this.url);
  }

  crear(request: UsuarioCreateRequest): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(this.url, request);
  }

  actualizar(id: number, request: UsuarioUpdateRequest): Observable<ApiResponse<unknown>> {
    return this.http.put<ApiResponse<unknown>>(`${this.url}/${id}`, request);
  }

  cambiarEstado(id: number, estado: boolean): Observable<ApiResponse<unknown>> {
    return this.http.patch<ApiResponse<unknown>>(`${this.url}/${id}/estado`, { estado });
  }
}
