import { Component } from '@angular/core';
import { LoginService } from '../../../features/login/login.service';

@Component({
  selector: 'app-topbar',
  imports: [],
  templateUrl: './topbar.html',
  styleUrl: './topbar.css',
})
export class Topbar {
  constructor(private loginService: LoginService) {}

  get usuario() {
    return this.loginService.getUsuario();
  }

  get iniciales(): string {
    const u = this.usuario;
    if (!u) return '?';
    return `${u.nombres?.[0] ?? ''}${u.apellidos?.[0] ?? ''}`.toUpperCase();
  }
}
