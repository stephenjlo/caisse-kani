import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, map, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, AuthSession } from '../models/auth.model';
import { expandRoles, isTokenExpired, parseJwt } from '../utils/jwt.util';

const TOKEN_STORAGE_KEY = 'caisse_jwt';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly sessionSubject = new BehaviorSubject<AuthSession | null>(null);
  readonly session$ = this.sessionSubject.asObservable();

  constructor(private readonly http: HttpClient) {
    this.restoreSession();
  }

  login(email: string, password: string): Observable<AuthSession> {
    return this.http.post<AuthResponse>(`${environment.apiBaseUrl}/auth/login`, { email, password }).pipe(
      map((response) => this.buildSession(response.token)),
      tap((session) => {
        localStorage.setItem(TOKEN_STORAGE_KEY, session.token);
        this.sessionSubject.next(session);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    this.sessionSubject.next(null);
  }

  get token(): string | null {
    return this.sessionSubject.value?.token ?? null;
  }

  get isAuthenticated(): boolean {
    return this.sessionSubject.value !== null;
  }

  get roles(): string[] {
    return this.sessionSubject.value?.roles ?? [];
  }

  get username(): string {
    return this.sessionSubject.value?.username ?? '';
  }

  hasAnyRole(expectedRoles: string[]): boolean {
    if (expectedRoles.length === 0) {
      return true;
    }

    return expectedRoles.some((role) => this.roles.includes(role));
  }

  getDefaultRoute(): string {
    if (this.hasAnyRole(['ROLE_TREASURER', 'ROLE_ADMIN'])) {
      return '/admin/dashboard';
    }

    return '/member/dashboard';
  }

  private restoreSession(): void {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      return;
    }

    const session = this.buildSession(token);
    if (isTokenExpired(session.payload)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      return;
    }

    this.sessionSubject.next(session);
  }

  private buildSession(token: string): AuthSession {
    const payload = parseJwt(token);
    const roles = expandRoles(payload.roles ?? []);
    const username = String(payload.username ?? payload.email ?? 'Utilisateur');

    return { token, payload, roles, username };
  }
}
