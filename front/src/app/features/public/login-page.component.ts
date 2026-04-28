import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs';
import { AuthService } from '@core/auth/services/auth.service';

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
      <mat-card class="login-card">
        <p class="eyebrow">Caisse Front</p>
        <h1>Connexion</h1>
        <p class="subtitle">Accès sécurisé à l'espace de trésorerie associative.</p>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="username" required>
            <mat-error *ngIf="hasFieldError('email')">{{ fieldError('email') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Mot de passe</mat-label>
            <input matInput type="password" formControlName="password" autocomplete="current-password" required>
            <mat-error *ngIf="hasFieldError('password')">{{ fieldError('password') }}</mat-error>
          </mat-form-field>

          <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

          <div class="form-actions">
            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading">
              <span *ngIf="!loading">Se connecter</span>
              <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
            </button>
          </div>
        </form>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .login-shell {
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 1rem;
      }

      .login-card {
        width: min(440px, 100%);
        padding: 1.25rem;
      }

      .eyebrow {
        margin: 0;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        font-size: 0.76rem;
        font-weight: 700;
        color: #475569;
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

      .form-actions {
        display: flex;
        justify-content: flex-end;
      }

      .form-actions button {
        min-width: 170px;
      }

      @media (max-width: 520px) {
        .form-actions button {
          width: 100%;
        }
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
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const { email, password } = this.form.getRawValue();

    this.auth
      .login(email, password)
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: () => {
          this.router.navigate([this.auth.getDefaultRoute()]);
        },
        error: (error) => {
          this.errorMessage = error?.error?.message ?? 'Échec de connexion. Vérifiez vos identifiants.';
        }
      });
  }

  hasFieldError(controlName: 'email' | 'password'): boolean {
    const control = this.form.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  fieldError(controlName: 'email' | 'password'): string {
    const control = this.form.get(controlName);

    if (!control?.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'Ce champ est obligatoire.';
    }

    if (controlName === 'email' && control.errors['email']) {
      return 'Adresse email invalide.';
    }

    return 'Valeur invalide.';
  }
}
