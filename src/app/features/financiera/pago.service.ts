import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, PagoListItem, PagoRequest } from './pago.model';

@Injectable({ providedIn: 'root' })
export class PagoService {
  private readonly url = `${environment.apiUrl}/api/pago`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<PagoListItem[]>> {
    return this.http.get<ApiResponse<PagoListItem[]>>(this.url);
  }

  crear(request: PagoRequest): Observable<ApiResponse<PagoListItem>> {
    return this.http.post<ApiResponse<PagoListItem>>(this.url, request);
  }
}
