import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, ServicioListItem, ServicioRequest, ServicioResponse } from './servicio.model';

@Injectable({ providedIn: 'root' })
export class ServicioService {
  private readonly url = `${environment.apiUrl}/api/servicio`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<ServicioListItem[]>> {
    return this.http.get<ApiResponse<ServicioListItem[]>>(this.url);
  }

  obtenerPorId(id: number): Observable<ApiResponse<ServicioResponse>> {
    return this.http.get<ApiResponse<ServicioResponse>>(`${this.url}/${id}`);
  }

  crear(request: ServicioRequest): Observable<ApiResponse<ServicioResponse>> {
    return this.http.post<ApiResponse<ServicioResponse>>(this.url, request);
  }

  actualizar(id: number, request: ServicioRequest): Observable<ApiResponse<ServicioResponse>> {
    return this.http.put<ApiResponse<ServicioResponse>>(`${this.url}/${id}`, request);
  }

  eliminar(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
