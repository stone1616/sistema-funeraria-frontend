import { HttpEvent, HttpInterceptorFn } from '@angular/common/http';
import { inject, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, throwError } from 'rxjs';
import { LoginService } from '../../features/login/login.service';

// Zone.js no parchea la Fetch API que usa el HttpClient, por lo que las respuestas
// llegan fuera de NgZone y Angular nunca dispara la detección de cambios al terminar
// una petición. Reingresamos explícitamente a la zona para que la vista se actualice sola.
function reenterZone<T>(zone: NgZone) {
  return (source: Observable<T>) =>
    new Observable<T>((subscriber) => {
      const subscription = source.subscribe({
        next: (value) => zone.run(() => subscriber.next(value)),
        error: (err) => zone.run(() => subscriber.error(err)),
        complete: () => zone.run(() => subscriber.complete()),
      });
      return () => subscription.unsubscribe();
    });
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const loginService = inject(LoginService);
  const router = inject(Router);
  const zone = inject(NgZone);
  const token = loginService.getToken();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err) => {
      if (err.status === 401) {
        loginService.logout();
        router.navigate(['/login']);
      }
      return throwError(() => err);
    }),
    reenterZone<HttpEvent<unknown>>(zone),
  );
};
