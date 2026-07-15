import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, ReservaSalaListItem, ReservaSalaRequest } from './reserva-sala.model';

@Injectable({ providedIn: 'root' })
export class ReservaSalaService {
  private readonly url = `${environment.apiUrl}/api/reserva-sala`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<ReservaSalaListItem[]>> {
    return this.http.get<ApiResponse<ReservaSalaListItem[]>>(this.url);
  }

  obtenerPorId(id: number): Observable<ApiResponse<ReservaSalaListItem>> {
    return this.http.get<ApiResponse<ReservaSalaListItem>>(`${this.url}/${id}`);
  }

  crear(request: ReservaSalaRequest): Observable<ApiResponse<ReservaSalaListItem>> {
    return this.http.post<ApiResponse<ReservaSalaListItem>>(this.url, request);
  }

  actualizar(id: number, request: ReservaSalaRequest): Observable<ApiResponse<ReservaSalaListItem>> {
    return this.http.put<ApiResponse<ReservaSalaListItem>>(`${this.url}/${id}`, request);
  }

  eliminar(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
