import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, LoginRequest, LoginResponse } from './login.model';

@Injectable({ providedIn: 'root' })
export class LoginService {
  private readonly url = `${environment.apiUrl}/api/auth`;

  readonly currentUserRole = signal<string | null>(null);

  constructor(private http: HttpClient) {
    const usr = this.getUsuario();
    this.currentUserRole.set(usr ? usr.rol : null);
  }

  login(request: LoginRequest): Observable<ApiResponse<LoginResponse>> {
    return this.http.post<ApiResponse<LoginResponse>>(`${this.url}/login`, request);
  }

  saveSession(data: LoginResponse): void {
    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data));
    this.currentUserRole.set(data.rol);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getUsuario(): LoginResponse | null {
    const raw = localStorage.getItem('usuario');
    return raw ? JSON.parse(raw) : null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    this.currentUserRole.set(null);
  }
}
