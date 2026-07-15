import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, ProductoListItem, ProductoRequest } from './producto.model';

@Injectable({ providedIn: 'root' })
export class ProductoService {
  private readonly url = `${environment.apiUrl}/api/producto`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<ProductoListItem[]>> {
    return this.http.get<ApiResponse<ProductoListItem[]>>(this.url);
  }

  crear(request: ProductoRequest): Observable<ApiResponse<ProductoListItem>> {
    return this.http.post<ApiResponse<ProductoListItem>>(this.url, request);
  }

  actualizar(id: number, request: ProductoRequest): Observable<ApiResponse<ProductoListItem>> {
    return this.http.put<ApiResponse<ProductoListItem>>(`${this.url}/${id}`, request);
  }

  eliminar(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
