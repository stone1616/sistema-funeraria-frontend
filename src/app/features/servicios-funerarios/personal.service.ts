import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, PersonalListItem, PersonalRequest } from './personal.model';

@Injectable({ providedIn: 'root' })
export class PersonalService {
  private readonly url = `${environment.apiUrl}/api/personal`;

  constructor(private http: HttpClient) {}

  listar(): Observable<ApiResponse<PersonalListItem[]>> {
    return this.http.get<ApiResponse<PersonalListItem[]>>(this.url);
  }

  crear(request: PersonalRequest): Observable<ApiResponse<PersonalListItem>> {
    return this.http.post<ApiResponse<PersonalListItem>>(this.url, request);
  }
}
