import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { LoginService } from '../../../features/login/login.service';

interface NavItem {
  label: string;
  icon: string;
  path?: string;
  enabled: boolean;
  roles?: string[];
}

@Component({
  selector: 'app-side-bar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './side-bar.html',
  styleUrl: './side-bar.css',
})
export class SideBar {
  constructor(private loginService: LoginService, private router: Router) {}

  logout() {
    this.loginService.logout();
    this.router.navigate(['/login']);
  }

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', icon: 'home', path: '/dashboard', enabled: true, roles: ['ADMIN', 'ASESOR', 'COORDINADOR'] },
    { label: 'Gestión de Clientes', icon: 'users', path: '/clientes', enabled: true, roles: ['ADMIN', 'ASESOR'] },
    { label: 'Servicios Funerarios', icon: 'flower', path: '/servicios-funerarios', enabled: true, roles: ['ADMIN', 'COORDINADOR'] },
    { label: 'Financiera', icon: 'coin', path: '/financiera', enabled: true, roles: ['ADMIN', 'ASESOR'] },
    { label: 'Inventario', icon: 'box', path: '/inventario', enabled: true, roles: ['ADMIN', 'COORDINADOR'] },
    { label: 'Reportes', icon: 'chart', enabled: false, roles: ['ADMIN'] },
    { label: 'Configuración', icon: 'gear', path: '/configuracion', enabled: true, roles: ['ADMIN'] },
  ];

  get filteredNavItems(): NavItem[] {
    const role = this.loginService.currentUserRole();
    return this.navItems.filter(
      (item) => !item.roles || (role && item.roles.includes(role))
    );
  }
}
