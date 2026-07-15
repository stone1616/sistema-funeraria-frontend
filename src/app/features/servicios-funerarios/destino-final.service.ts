import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, DestinoFinalListItem, DestinoFinalRequest } from './destino-final.model';

@Injectable({ providedIn: 'root' })
export class DestinoFinalService {
  private readonly url = `${environment.apiUrl}/api/destino-final`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<DestinoFinalListItem[]>> {
    return this.http.get<ApiResponse<DestinoFinalListItem[]>>(this.url);
  }

  obtenerPorId(id: number): Observable<ApiResponse<DestinoFinalListItem>> {
    return this.http.get<ApiResponse<DestinoFinalListItem>>(`${this.url}/${id}`);
  }

  crear(request: DestinoFinalRequest): Observable<ApiResponse<DestinoFinalListItem>> {
    return this.http.post<ApiResponse<DestinoFinalListItem>>(this.url, request);
  }

  actualizar(id: number, request: DestinoFinalRequest): Observable<ApiResponse<DestinoFinalListItem>> {
    return this.http.put<ApiResponse<DestinoFinalListItem>>(`${this.url}/${id}`, request);
  }

  eliminar(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
