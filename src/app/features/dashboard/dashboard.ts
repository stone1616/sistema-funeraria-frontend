import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { LoginService } from '../login/login.service';

@Component({
  selector: 'app-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  constructor(private loginService: LoginService, private router: Router) {}

  get usuario() {
    return this.loginService.getUsuario();
  }

  goToClientes() {
    this.router.navigate(['/clientes']);
  }
}
