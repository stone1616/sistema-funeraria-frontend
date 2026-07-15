import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, ComprobanteListItem, ComprobanteRequest } from './comprobante.model';

@Injectable({ providedIn: 'root' })
export class ComprobanteService {
  private readonly url = `${environment.apiUrl}/api/comprobante`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<ComprobanteListItem[]>> {
    return this.http.get<ApiResponse<ComprobanteListItem[]>>(this.url);
  }

  crear(request: ComprobanteRequest): Observable<ApiResponse<ComprobanteListItem>> {
    return this.http.post<ApiResponse<ComprobanteListItem>>(this.url, request);
  }

  actualizar(id: number, request: ComprobanteRequest): Observable<ApiResponse<ComprobanteListItem>> {
    return this.http.put<ApiResponse<ComprobanteListItem>>(`${this.url}/${id}`, request);
  }

  eliminar(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
