import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatButtonModule],
  template: `
    <mat-toolbar color="primary" class="topbar">
      <button class="brand" mat-button [routerLink]="auth.isAuthenticated ? auth.getDefaultRoute() : '/login'">Caisse</button>

      <div class="nav-links" *ngIf="auth.isAuthenticated">
        <button mat-button [routerLink]="'/member/dashboard'" routerLinkActive="active-link" *ngIf="hasRole(['ROLE_MEMBER'])">Membre</button>
        <button mat-button [routerLink]="'/member/statement'" routerLinkActive="active-link" *ngIf="hasRole(['ROLE_MEMBER'])">Mouvements</button>
        <button mat-button [routerLink]="'/member/occurrences'" routerLinkActive="active-link" *ngIf="hasRole(['ROLE_MEMBER'])">Occurrences</button>
        <button mat-button [routerLink]="'/member/exceptional-events'" routerLinkActive="active-link" *ngIf="hasRole(['ROLE_MEMBER'])">Exceptionnels</button>
        <button mat-button [routerLink]="'/member/loans'" routerLinkActive="active-link" *ngIf="hasRole(['ROLE_MEMBER'])">Prêts</button>

        <button mat-button [routerLink]="'/admin/dashboard'" routerLinkActive="active-link" *ngIf="hasRole(['ROLE_TREASURER', 'ROLE_ADMIN'])">Trésorier</button>
        <button mat-button [routerLink]="'/admin/movements'" routerLinkActive="active-link" *ngIf="hasRole(['ROLE_TREASURER', 'ROLE_ADMIN'])">Saisies</button>
        <button mat-button [routerLink]="'/admin/cash-out'" routerLinkActive="active-link" *ngIf="hasRole(['ROLE_TREASURER', 'ROLE_ADMIN'])">Décaissement</button>
        <button mat-button [routerLink]="'/admin/manage'" routerLinkActive="active-link" *ngIf="hasRole(['ROLE_TREASURER', 'ROLE_ADMIN'])">Gestion</button>
      </div>

      <span class="spacer"></span>

      <span *ngIf="auth.isAuthenticated" class="user-label">{{ auth.username }}</span>
      <button mat-stroked-button *ngIf="auth.isAuthenticated" (click)="logout()">Déconnexion</button>
      <a mat-stroked-button *ngIf="!auth.isAuthenticated" routerLink="/login">Connexion</a>
    </mat-toolbar>

    <router-outlet></router-outlet>
  `,
  styles: [
    `
      .topbar {
        position: sticky;
        top: 0;
        z-index: 10;
        gap: 0.5rem;
      }

      .brand {
        color: #fff;
        font-size: 1.15rem;
        font-weight: 600;
        margin-right: 0.5rem;
      }

      .nav-links {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
      }

      .spacer {
        flex: 1;
      }

      .user-label {
        margin-right: 0.8rem;
        font-size: 0.9rem;
      }

      .active-link {
        background: rgba(255, 255, 255, 0.15);
      }

      @media (max-width: 840px) {
        .user-label {
          display: none;
        }
      }
    `
  ]
})
export class AppComponent {
  constructor(public readonly auth: AuthService, private readonly router: Router) {}

  hasRole(roles: string[]): boolean {
    return this.auth.hasAnyRole(roles);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
