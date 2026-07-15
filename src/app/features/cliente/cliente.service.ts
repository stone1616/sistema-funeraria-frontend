import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, ClienteListItem, ClienteRequest } from './cliente.model';

@Injectable({ providedIn: 'root' })
export class ClienteService {
  private readonly url = `${environment.apiUrl}/api/cliente`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<ClienteListItem[]>> {
    return this.http.get<ApiResponse<ClienteListItem[]>>(this.url);
  }

  crear(request: ClienteRequest): Observable<ApiResponse<ClienteListItem>> {
    return this.http.post<ApiResponse<ClienteListItem>>(this.url, request);
  }
}
