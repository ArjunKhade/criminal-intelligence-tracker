import { Language } from './core/language';
import {
  ApplicationConfig,
  provideAppInitializer,
  inject,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { tap } from 'rxjs';
import { routes } from './app.routes';
import { Store, uid } from './core/store';
const api: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);
  const s = inject(Store),
    token = s.session()?.token;
  return next(
    req.clone({
      setHeaders: { 'X-Request-ID': uid(), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    }),
  ).pipe(
    tap({
      error: (e) => {
        if (e.status === 401) s.logout('Unauthorized');
      },
    }),
  );
};
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(() =>
      inject(Language).setHindi(localStorage.getItem('netra.language') === 'hi-IN'),
    ),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([api])),
  ],
};
