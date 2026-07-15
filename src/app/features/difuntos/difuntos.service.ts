import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, DifuntoListItem, DifuntoRequest, DifuntoResponse } from './difuntos.model';

@Injectable({ providedIn: 'root' })
export class DifuntosService {
  private readonly url = `${environment.apiUrl}/api/difunto`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<DifuntoListItem[]>> {
    return this.http.get<ApiResponse<DifuntoListItem[]>>(this.url);
  }

  obtenerPorId(id: number): Observable<ApiResponse<DifuntoResponse>> {
    return this.http.get<ApiResponse<DifuntoResponse>>(`${this.url}/${id}`);
  }

  crear(request: DifuntoRequest): Observable<ApiResponse<DifuntoResponse>> {
    return this.http.post<ApiResponse<DifuntoResponse>>(this.url, request);
  }

  actualizar(id: number, request: DifuntoRequest): Observable<ApiResponse<DifuntoResponse>> {
    return this.http.put<ApiResponse<DifuntoResponse>>(`${this.url}/${id}`, request);
  }

  eliminar(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
