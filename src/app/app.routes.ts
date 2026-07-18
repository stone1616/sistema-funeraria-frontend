import { Routes } from '@angular/router';
import { Login } from './features/login/login';
import { Layout } from './shared/components/layout/layout';
import { Dashboard } from './features/dashboard/dashboard';
import { Difuntos } from './features/difuntos/difuntos';
import { ServiciosFunerarios } from './features/servicios-funerarios/servicios-funerarios';
import { Financiera } from './features/financiera/financiera';
import { Inventario } from './features/inventario/inventario';
import { Configuracion } from './features/configuracion/configuracion';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: Dashboard, data: { roles: ['ADMIN', 'ASESOR', 'COORDINADOR'] } },
      { path: 'clientes', component: Difuntos, data: { roles: ['ADMIN', 'ASESOR'] } },
      { path: 'servicios-funerarios', component: ServiciosFunerarios, data: { roles: ['ADMIN', 'COORDINADOR'] } },
      { path: 'financiera', component: Financiera, data: { roles: ['ADMIN', 'ASESOR'] } },
      { path: 'inventario', component: Inventario, data: { roles: ['ADMIN', 'COORDINADOR'] } },
      { path: 'configuracion', component: Configuracion, data: { roles: ['ADMIN'] } },
    ],
  },
];
