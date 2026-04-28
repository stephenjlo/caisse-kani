import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '@core/auth/services/auth.service';
import { HttpErrorService } from '@core/api/services/http-error.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const httpErrors = inject(HttpErrorService);

  return next(req).pipe(
    catchError((error: unknown) => {
      httpErrors.capture(error, req.url);

      if (error instanceof HttpErrorResponse && error.status === 401 && !req.url.includes('/auth/login')) {
        auth.logout();
        router.navigate(['/login']);
      }

      return throwError(() => error);
    })
  );
};
