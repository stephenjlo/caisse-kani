import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="login-shell">
      <mat-card>
        <h1>Connexion</h1>
        <p class="subtitle">Accès à la caisse associative</p>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="username">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Mot de passe</mat-label>
            <input matInput type="password" formControlName="password" autocomplete="current-password">
          </mat-form-field>

          <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading">
            <span *ngIf="!loading">Se connecter</span>
            <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
          </button>
        </form>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .login-shell {
        min-height: calc(100vh - 64px);
        display: grid;
        place-items: center;
        padding: 1rem;
      }

      mat-card {
        width: min(440px, 100%);
        padding: 1.2rem;
      }

      h1 {
        margin: 0;
      }

      .subtitle {
        margin: 0.4rem 0 1.2rem;
        color: #5f6368;
      }

      form {
        display: grid;
        gap: 0.9rem;
      }
    `
  ]
})
export class LoginPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  loading = false;
  errorMessage = '';

  constructor(private readonly auth: AuthService, private readonly router: Router) {}

  ngOnInit(): void {
    if (this.auth.isAuthenticated) {
      this.router.navigate([this.auth.getDefaultRoute()]);
    }
  }

  submit(): void {
    if (this.form.invalid || this.loading) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const { email, password } = this.form.getRawValue();

    this.auth.login(email, password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate([this.auth.getDefaultRoute()]);
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error?.error?.message ?? 'Échec de connexion. Vérifiez vos identifiants.';
      }
    });
  }
}
