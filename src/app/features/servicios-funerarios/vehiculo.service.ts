import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, VehiculoListItem, VehiculoRequest } from './vehiculo.model';

@Injectable({ providedIn: 'root' })
export class VehiculoService {
  private readonly url = `${environment.apiUrl}/api/vehiculo`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<VehiculoListItem[]>> {
    return this.http.get<ApiResponse<VehiculoListItem[]>>(this.url);
  }

  crear(request: VehiculoRequest): Observable<ApiResponse<VehiculoListItem>> {
    return this.http.post<ApiResponse<VehiculoListItem>>(this.url, request);
  }

  actualizar(id: number, request: VehiculoRequest): Observable<ApiResponse<VehiculoListItem>> {
    return this.http.put<ApiResponse<VehiculoListItem>>(`${this.url}/${id}`, request);
  }
}
