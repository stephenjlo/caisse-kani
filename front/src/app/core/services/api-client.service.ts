import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HydraCollection } from '../models/api.model';

@Injectable({ providedIn: 'root' })
export class ApiClientService {
  readonly apiBaseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  get<T>(path: string, params?: Record<string, string | number | boolean | null | undefined>): Observable<T> {
    return this.http.get<T>(this.toUrl(path), { params: this.toHttpParams(params) });
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.toUrl(path), body);
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(this.toUrl(path), body);
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(this.toUrl(path));
  }

  getCollection<T>(path: string, params?: Record<string, string | number | boolean | null | undefined>): Observable<T[]> {
    return this.get<HydraCollection<T> | T[]>(path, params).pipe(
      map((result) => {
        if (Array.isArray(result)) {
          return result;
        }

        return result['hydra:member'] ?? result.member ?? [];
      })
    );
  }

  toIri(resourcePlural: string, id: number): string {
    return `/api/${resourcePlural}/${id}`;
  }

  private toUrl(path: string): string {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;

    return `${this.apiBaseUrl}${normalizedPath}`;
  }

  private toHttpParams(params?: Record<string, string | number | boolean | null | undefined>): HttpParams {
    let httpParams = new HttpParams();

    if (!params) {
      return httpParams;
    }

    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined || value === '') {
        continue;
      }

      httpParams = httpParams.set(key, String(value));
    }

    return httpParams;
  }
}
