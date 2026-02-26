import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { Loan } from '../../../core/models/domain.model';
import { LoansApiService } from '../../../core/services/loans-api.service';
import { FcfaCurrencyPipe } from '../../../shared/pipes/fcfa-currency.pipe';

@Component({
  selector: 'app-member-loans-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTableModule,
    FcfaCurrencyPipe
  ],
  template: `
    <section class="page-shell">
      <h2>Mes prêts</h2>

      <mat-card>
        <h3>Demander un prêt</h3>
        <form [formGroup]="requestForm" (ngSubmit)="submitRequest()" class="request-form">
          <mat-form-field appearance="outline">
            <mat-label>Montant demandé</mat-label>
            <input matInput type="number" min="1" formControlName="amountRequested">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Motif</mat-label>
            <textarea matInput rows="2" formControlName="reason"></textarea>
          </mat-form-field>

          <button mat-flat-button color="primary" type="submit" [disabled]="requestForm.invalid || submitting">
            Soumettre la demande
          </button>

          <p class="success-message" *ngIf="successMessage">{{ successMessage }}</p>
          <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>
        </form>
      </mat-card>

      <div *ngIf="loading" class="loading-wrap">
        <mat-spinner diameter="34"></mat-spinner>
      </div>

      <mat-card class="table-card" *ngIf="!loading">
        <h3>Historique des prêts</h3>

        <table mat-table [dataSource]="loans">
          <ng-container matColumnDef="id">
            <th mat-header-cell *matHeaderCellDef>#</th>
            <td mat-cell *matCellDef="let loan">{{ loan.id }}</td>
          </ng-container>

          <ng-container matColumnDef="amountRequested">
            <th mat-header-cell *matHeaderCellDef>Demandé</th>
            <td mat-cell *matCellDef="let loan">{{ loan.amountRequested | fcfaCurrency }}</td>
          </ng-container>

          <ng-container matColumnDef="amountApproved">
            <th mat-header-cell *matHeaderCellDef>Approuvé</th>
            <td mat-cell *matCellDef="let loan">{{ loan.amountApproved ? (loan.amountApproved | fcfaCurrency) : '-' }}</td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Statut</th>
            <td mat-cell *matCellDef="let loan">{{ toFrenchStatus(loan.status) }}</td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        </table>
      </mat-card>
    </section>
  `,
  styles: [
    `
      .request-form {
        display: grid;
        gap: 0.8rem;
      }

      .loading-wrap {
        display: flex;
        justify-content: center;
        margin-top: 1rem;
      }
    `
  ]
})
export class MemberLoansPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  readonly requestForm = this.fb.nonNullable.group({
    amountRequested: [0, [Validators.required, Validators.min(1)]],
    reason: ['', [Validators.required, Validators.minLength(3)]]
  });

  displayedColumns = ['id', 'amountRequested', 'amountApproved', 'status'];
  loans: Loan[] = [];
  loading = false;
  submitting = false;
  errorMessage = '';
  successMessage = '';

  constructor(private readonly loansApi: LoansApiService) {}

  ngOnInit(): void {
    this.loadLoans();
  }

  submitRequest(): void {
    if (this.requestForm.invalid || this.submitting) {
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const { amountRequested, reason } = this.requestForm.getRawValue();

    this.loansApi.requestLoan(amountRequested, reason).subscribe({
      next: () => {
        this.submitting = false;
        this.successMessage = 'Demande envoyée avec succès.';
        this.requestForm.reset({ amountRequested: 0, reason: '' });
        this.loadLoans();
      },
      error: () => {
        this.submitting = false;
        this.errorMessage = 'Échec de la demande de prêt.';
      }
    });
  }

  toFrenchStatus(status: string): string {
    const map: Record<string, string> = {
      REQUESTED: 'Demandé',
      APPROVED: 'Approuvé',
      REJECTED: 'Rejeté',
      DISBURSED: 'Décaissé',
      CLOSED: 'Clôturé'
    };

    return map[status] ?? status;
  }

  private loadLoans(): void {
    this.loading = true;

    this.loansApi.listLoans().subscribe({
      next: (loans) => {
        this.loading = false;
        this.loans = [...loans].sort((a, b) => b.id - a.id);
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Impossible de charger les prêts.';
      }
    });
  }
}
