import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, AsignacionVehiculoListItem, AsignacionVehiculoRequest } from './asignacion-vehiculo.model';

@Injectable({ providedIn: 'root' })
export class AsignacionVehiculoService {
  private readonly url = `${environment.apiUrl}/api/asignacion-vehiculo`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<AsignacionVehiculoListItem[]>> {
    return this.http.get<ApiResponse<AsignacionVehiculoListItem[]>>(this.url);
  }

  obtenerPorId(id: number): Observable<ApiResponse<AsignacionVehiculoListItem>> {
    return this.http.get<ApiResponse<AsignacionVehiculoListItem>>(`${this.url}/${id}`);
  }

  crear(request: AsignacionVehiculoRequest): Observable<ApiResponse<AsignacionVehiculoListItem>> {
    return this.http.post<ApiResponse<AsignacionVehiculoListItem>>(this.url, request);
  }

  actualizar(id: number, request: AsignacionVehiculoRequest): Observable<ApiResponse<AsignacionVehiculoListItem>> {
    return this.http.put<ApiResponse<AsignacionVehiculoListItem>>(`${this.url}/${id}`, request);
  }

  eliminar(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
