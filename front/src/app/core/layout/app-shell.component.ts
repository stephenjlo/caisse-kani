import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs';
import { AuthService } from '@core/auth/services/auth.service';
import { NavItem } from '@core/layout/models/nav-item.model';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatSidenavModule,
    MatListModule,
    MatDividerModule,
    MatMenuModule,
    MatTooltipModule,
    MatIconModule
  ],
  template: `
    <ng-container *ngIf="auth.isAuthenticated; else publicLayout">
      <mat-sidenav-container class="app-shell">
        <mat-sidenav
          class="side-nav"
          [class.collapsed]="isDesktopCollapsed && !isMobile"
          [mode]="sidenavMode"
          [opened]="sidenavOpened"
          (closedStart)="mobileNavOpen = false"
        >
          <div class="brand-block">
            <div class="brand-mark">CA</div>

            <div class="brand-copy" *ngIf="showNavCopy">
              <p class="brand-eyebrow">Association</p>
              <h2>Caisse</h2>
              <p class="brand-user">{{ auth.username }}</p>
            </div>
          </div>

          <p class="group-label" *ngIf="showNavCopy && hasRole(['ROLE_MEMBER'])">Espace membre</p>
          <mat-nav-list *ngIf="hasRole(['ROLE_MEMBER'])">
            <a
              mat-list-item
              class="nav-item"
              *ngFor="let item of memberNav"
              [routerLink]="item.path"
              routerLinkActive="active-nav-item"
              [routerLinkActiveOptions]="{ exact: true }"
              [matTooltip]="collapsedNavTooltip(item.label)"
              [matTooltipDisabled]="showNavCopy"
              matTooltipPosition="right"
              (click)="onNavItemSelected()"
            >
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle *ngIf="showNavCopy">{{ item.label }}</span>
              <span matListItemLine *ngIf="showNavCopy">{{ item.description }}</span>
            </a>
          </mat-nav-list>

          <mat-divider *ngIf="hasRole(['ROLE_MEMBER']) && hasRole(['ROLE_TREASURER', 'ROLE_ADMIN'])"></mat-divider>

          <p class="group-label" *ngIf="showNavCopy && hasRole(['ROLE_TREASURER', 'ROLE_ADMIN'])">Administration</p>
          <mat-nav-list *ngIf="hasRole(['ROLE_TREASURER', 'ROLE_ADMIN'])">
            <a
              mat-list-item
              class="nav-item"
              *ngFor="let item of adminNav"
              [routerLink]="item.path"
              routerLinkActive="active-nav-item"
              [routerLinkActiveOptions]="{ exact: true }"
              [matTooltip]="collapsedNavTooltip(item.label)"
              [matTooltipDisabled]="showNavCopy"
              matTooltipPosition="right"
              (click)="onNavItemSelected()"
            >
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle *ngIf="showNavCopy">{{ item.label }}</span>
              <span matListItemLine *ngIf="showNavCopy">{{ item.description }}</span>
            </a>
          </mat-nav-list>

          <div class="side-footer">
            <button mat-stroked-button color="primary" (click)="logout()" [matTooltip]="showNavCopy ? '' : 'Déconnexion'" matTooltipPosition="right">
              <mat-icon>logout</mat-icon>
              <span *ngIf="showNavCopy">Déconnexion</span>
            </button>
          </div>
        </mat-sidenav>

        <mat-sidenav-content>
          <mat-toolbar class="topbar">
            <div class="topbar-left">
              <button
                mat-icon-button
                type="button"
                class="menu-button"
                (click)="toggleNav()"
                [attr.aria-label]="isMobile ? 'Ouvrir ou fermer le menu' : 'Réduire ou étendre la navigation'"
              >
                <mat-icon>{{ navToggleIcon }}</mat-icon>
              </button>

              <div class="title-block">
                <p class="app-name">Caisse Associative</p>
                <h1>{{ currentSectionTitle }}</h1>
              </div>
            </div>

            <div class="topbar-right">
              <div class="quick-actions" *ngIf="hasRole(['ROLE_TREASURER', 'ROLE_ADMIN'])">
                <a mat-flat-button color="primary" routerLink="/admin/movements">Nouvelle saisie</a>
                <a mat-stroked-button color="primary" routerLink="/admin/cash-out">Décaissement</a>
              </div>

              <button type="button" class="user-trigger" [matMenuTriggerFor]="userMenu" aria-label="Ouvrir le menu utilisateur">
                <span class="user-avatar">{{ userInitials }}</span>
                <span class="user-meta">
                  <span class="user-name">{{ auth.username }}</span>
                  <span class="user-role">{{ currentRoleLabel }}</span>
                </span>
                <mat-icon class="user-caret">expand_more</mat-icon>
              </button>
            </div>
          </mat-toolbar>

          <mat-menu #userMenu="matMenu" xPosition="before">
            <button mat-menu-item disabled>
              <mat-icon>account_circle</mat-icon>
              <span>{{ auth.username }}</span>
            </button>
            <button mat-menu-item disabled>
              <mat-icon>verified_user</mat-icon>
              <span>{{ currentRoleLabel }}</span>
            </button>
            <mat-divider></mat-divider>
            <button mat-menu-item (click)="logout()">
              <mat-icon>logout</mat-icon>
              <span>Déconnexion</span>
            </button>
          </mat-menu>

          <main class="content-area">
            <router-outlet></router-outlet>
          </main>
        </mat-sidenav-content>
      </mat-sidenav-container>
    </ng-container>

    <ng-template #publicLayout>
      <router-outlet></router-outlet>
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
      }

      .app-shell {
        min-height: 100vh;
        background: var(--color-background);
      }

      .side-nav {
        width: 296px;
        border-right: 1px solid var(--color-border);
        background: var(--color-surface);
        transition: width 220ms ease;
        display: flex;
        flex-direction: column;
      }

      .side-nav.collapsed {
        width: 86px;
      }

      .brand-block {
        display: flex;
        align-items: center;
        gap: 0.9rem;
        padding: 1rem 0.9rem 0.7rem;
      }

      .brand-mark {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        display: grid;
        place-items: center;
        font-weight: 700;
        font-size: 0.85rem;
        color: #ffffff;
        background: linear-gradient(135deg, #1659d8 0%, #2375e8 100%);
      }

      .brand-copy {
        display: grid;
        gap: 0.08rem;
      }

      .brand-eyebrow {
        margin: 0;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        font-size: 0.68rem;
        color: #607089;
      }

      h2 {
        margin: 0;
        font-size: 1.08rem;
        color: #0f172a;
      }

      .brand-user {
        margin: 0;
        font-size: 0.86rem;
        color: #3d4e68;
      }

      .group-label {
        margin: 0.55rem 0 0.24rem;
        padding: 0 1rem;
        font-size: 0.73rem;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        font-weight: 700;
        color: #607089;
      }

      .nav-item {
        margin-inline: 0.48rem;
        border-radius: 10px;
      }

      .active-nav-item {
        background: rgba(22, 89, 216, 0.12);
        color: #0f172a;
      }

      mat-divider {
        margin: 0.6rem 0;
      }

      .side-footer {
        margin-top: auto;
        padding: 0.8rem;
      }

      .side-footer button {
        width: 100%;
        display: inline-flex;
        justify-content: center;
        gap: 0.5rem;
      }

      .topbar {
        position: sticky;
        top: 0;
        z-index: 20;
        min-height: 72px;
        border-bottom: 1px solid var(--color-border);
        background: rgba(255, 255, 255, 0.92);
        backdrop-filter: blur(6px);
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        padding-inline: 0.75rem 1.1rem;
      }

      .topbar-left,
      .topbar-right {
        display: flex;
        align-items: center;
        gap: 0.7rem;
      }

      .menu-button {
        flex-shrink: 0;
      }

      .title-block {
        display: grid;
        gap: 0.06rem;
      }

      .app-name {
        margin: 0;
        font-size: 0.72rem;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: #607089;
      }

      h1 {
        margin: 0;
        font-size: clamp(1rem, 1.35vw, 1.25rem);
        color: #0f172a;
      }

      .quick-actions {
        display: flex;
        align-items: center;
        gap: 0.42rem;
      }

      .user-trigger {
        border: 1px solid rgba(15, 23, 42, 0.26);
        border-radius: 999px;
        background: #fff;
        min-height: 42px;
        padding: 0.38rem 0.62rem;
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        color: #0f172a;
      }

      .user-avatar {
        width: 28px;
        height: 28px;
        border-radius: 999px;
        display: grid;
        place-items: center;
        font-size: 0.74rem;
        font-weight: 700;
        color: #1659d8;
        background: rgba(22, 89, 216, 0.14);
      }

      .user-meta {
        display: grid;
        text-align: left;
        line-height: 1.08;
      }

      .user-name {
        font-size: 0.84rem;
        color: #0f172a;
      }

      .user-role {
        font-size: 0.74rem;
        color: #607089;
      }

      .user-caret {
        color: #607089;
        font-size: 20px;
        width: 20px;
        height: 20px;
      }

      .content-area {
        padding: 1.1rem;
      }

      @media (max-width: 1120px) {
        .quick-actions {
          display: none;
        }

        .user-meta {
          display: none;
        }
      }

      @media (max-width: 820px) {
        .topbar {
          padding-inline: 0.45rem 0.7rem;
        }

        .content-area {
          padding: 0.72rem;
        }
      }
    `
  ]
})
export class AppShellComponent implements OnInit {
  readonly memberNav: NavItem[] = [
    { path: '/member/dashboard', label: 'Dashboard', description: 'Vue globale de vos statuts', icon: 'space_dashboard' },
    { path: '/member/statement', label: 'Mouvements', description: 'Historique détaillé des opérations', icon: 'receipt_long' },
    { path: '/member/occurrences', label: 'Occurrences', description: 'Suivi ordinaire par dimanche', icon: 'event_repeat' },
    { path: '/member/exceptional-events', label: 'Exceptionnels', description: 'Suivi des événements spéciaux', icon: 'celebration' },
    { path: '/member/loans', label: 'Prêts', description: 'Demandes et historique de prêts', icon: 'account_balance_wallet' }
  ];

  readonly adminNav: NavItem[] = [
    { path: '/admin/dashboard', label: 'Dashboard admin', description: 'Consolidation des soldes', icon: 'monitoring' },
    { path: '/admin/movements', label: 'Saisies', description: 'Paiements ordinaires et exceptionnels', icon: 'edit_note' },
    { path: '/admin/cash-out', label: 'Décaissement', description: 'Sorties avec répartition des sources', icon: 'payments' },
    { path: '/admin/manage', label: 'Gestion', description: 'Liens rapides API et administration', icon: 'settings' }
  ];

  isMobile = false;
  mobileNavOpen = false;
  isDesktopCollapsed = false;

  constructor(public readonly auth: AuthService, private readonly router: Router) {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        if (this.isMobile) {
          this.mobileNavOpen = false;
        }
      });
  }

  ngOnInit(): void {
    this.syncViewport();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.syncViewport();
  }

  get sidenavMode(): 'over' | 'side' {
    return this.isMobile ? 'over' : 'side';
  }

  get sidenavOpened(): boolean {
    return this.isMobile ? this.mobileNavOpen : true;
  }

  get showNavCopy(): boolean {
    return this.isMobile || !this.isDesktopCollapsed;
  }

  get navToggleIcon(): string {
    if (this.isMobile) {
      return this.mobileNavOpen ? 'close' : 'menu';
    }

    return this.isDesktopCollapsed ? 'menu_open' : 'menu';
  }

  get userInitials(): string {
    return this.auth.username
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((chunk) => chunk.charAt(0).toUpperCase())
      .join('') || 'U';
  }

  get currentRoleLabel(): string {
    if (this.auth.hasAnyRole(['ROLE_ADMIN'])) {
      return 'Administrateur';
    }

    if (this.auth.hasAnyRole(['ROLE_TREASURER'])) {
      return 'Trésorier';
    }

    return 'Membre';
  }

  hasRole(roles: string[]): boolean {
    return this.auth.hasAnyRole(roles);
  }

  collapsedNavTooltip(label: string): string {
    return this.showNavCopy ? '' : label;
  }

  onNavItemSelected(): void {
    if (this.isMobile) {
      this.mobileNavOpen = false;
    }
  }

  toggleNav(): void {
    if (this.isMobile) {
      this.mobileNavOpen = !this.mobileNavOpen;
      return;
    }

    this.isDesktopCollapsed = !this.isDesktopCollapsed;
  }

  get currentSectionTitle(): string {
    const { url } = this.router;
    if (url.startsWith('/member/dashboard')) {
      return 'Cockpit membre';
    }
    if (url.startsWith('/member/statement')) {
      return 'Mouvements personnels';
    }
    if (url.startsWith('/member/occurrences')) {
      return 'Statut des occurrences';
    }
    if (url.startsWith('/member/exceptional-events')) {
      return 'Statut exceptionnel';
    }
    if (url.startsWith('/member/loans')) {
      return 'Demandes de prêts';
    }
    if (url.startsWith('/admin/dashboard')) {
      return 'Cockpit trésorerie';
    }
    if (url.startsWith('/admin/movements')) {
      return 'Saisie des mouvements';
    }
    if (url.startsWith('/admin/cash-out')) {
      return 'Décaissement exceptionnel';
    }
    if (url.startsWith('/admin/manage')) {
      return 'Gestion et paramètres';
    }

    return 'Espace Caisse';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  private syncViewport(): void {
    if (typeof window === 'undefined') {
      this.isMobile = false;
      return;
    }

    this.isMobile = window.innerWidth < 1024;
    if (!this.isMobile) {
      this.mobileNavOpen = false;
    }
  }
}
