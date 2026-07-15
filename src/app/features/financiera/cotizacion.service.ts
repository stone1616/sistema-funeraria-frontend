import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, CotizacionListItem, CotizacionRequest } from './cotizacion.model';

@Injectable({ providedIn: 'root' })
export class CotizacionService {
  private readonly url = `${environment.apiUrl}/api/cotizacion`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<CotizacionListItem[]>> {
    return this.http.get<ApiResponse<CotizacionListItem[]>>(this.url);
  }

  crear(request: CotizacionRequest): Observable<ApiResponse<CotizacionListItem>> {
    return this.http.post<ApiResponse<CotizacionListItem>>(this.url, request);
  }

  actualizar(id: number, request: CotizacionRequest): Observable<ApiResponse<CotizacionListItem>> {
    return this.http.put<ApiResponse<CotizacionListItem>>(`${this.url}/${id}`, request);
  }

  eliminar(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
