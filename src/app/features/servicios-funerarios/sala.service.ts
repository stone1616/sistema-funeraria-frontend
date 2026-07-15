import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, SalaListItem, SalaRequest } from './sala.model';

@Injectable({ providedIn: 'root' })
export class SalaService {
  private readonly url = `${environment.apiUrl}/api/sala`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<SalaListItem[]>> {
    return this.http.get<ApiResponse<SalaListItem[]>>(this.url);
  }

  crear(request: SalaRequest): Observable<ApiResponse<SalaListItem>> {
    return this.http.post<ApiResponse<SalaListItem>>(this.url, request);
  }
}
