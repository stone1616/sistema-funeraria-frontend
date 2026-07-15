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
      { path: 'dashboard', component: Dashboard },
      { path: 'clientes', component: Difuntos },
      { path: 'servicios-funerarios', component: ServiciosFunerarios },
      { path: 'financiera', component: Financiera },
      { path: 'inventario', component: Inventario },
      { path: 'configuracion', component: Configuracion },
    ],
  },
];
