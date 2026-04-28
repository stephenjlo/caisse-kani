import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { HttpAppError } from '../models/http-error.model';

@Injectable({ providedIn: 'root' })
export class HttpErrorService {
  private readonly errorSubject = new Subject<HttpAppError>();
  readonly errors$ = this.errorSubject.asObservable();

  capture(error: unknown, requestUrl: string, fallbackMessage = 'Une erreur technique est survenue.'): HttpAppError {
    const normalized: HttpAppError = {
      status: error instanceof HttpErrorResponse ? error.status : 0,
      url: requestUrl,
      message: this.resolveMessage(error, fallbackMessage),
      timestamp: new Date().toISOString()
    };

    this.errorSubject.next(normalized);

    return normalized;
  }

  private resolveMessage(error: unknown, fallbackMessage: string): string {
    if (!(error instanceof HttpErrorResponse)) {
      return fallbackMessage;
    }

    const payload = error.error as Record<string, unknown> | string | null;

    if (typeof payload === 'string' && payload.trim()) {
      return payload;
    }

    if (payload && typeof payload === 'object') {
      const hydraDescription = payload['hydra:description'];
      if (typeof hydraDescription === 'string' && hydraDescription.trim()) {
        return hydraDescription;
      }

      const message = payload['message'];
      if (typeof message === 'string' && message.trim()) {
        return message;
      }

      const detail = payload['detail'];
      if (typeof detail === 'string' && detail.trim()) {
        return detail;
      }
    }

    if (typeof error.message === 'string' && error.message.trim()) {
      return error.message;
    }

    return fallbackMessage;
  }
}
