import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, MovimientoListItem, MovimientoRequest } from './movimiento.model';

@Injectable({ providedIn: 'root' })
export class MovimientoService {
  private readonly url = `${environment.apiUrl}/api/movimiento-inventario`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<MovimientoListItem[]>> {
    return this.http.get<ApiResponse<MovimientoListItem[]>>(this.url);
  }

  crear(request: MovimientoRequest): Observable<ApiResponse<MovimientoListItem>> {
    return this.http.post<ApiResponse<MovimientoListItem>>(this.url, request);
  }
}
