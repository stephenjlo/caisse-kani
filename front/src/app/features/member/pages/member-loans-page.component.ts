import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { Loan } from '@core/api/models/domain.model';
import { LoansApiService } from '@core/api/services/loans-api.service';
import { FcfaCurrencyPipe } from '@shared/pipes/fcfa-currency.pipe';
import { EmptyStateComponent } from '@shared/ui/empty-state.component';
import { LoadingSkeletonComponent } from '@shared/ui/loading-skeleton.component';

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
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    FcfaCurrencyPipe,
    EmptyStateComponent,
    LoadingSkeletonComponent
  ],
  template: `
    <section class="page-shell page-shell--wide loans-page">
      <h2>Mes prêts</h2>

      <mat-card class="form-card">
        <h3>Demander un prêt</h3>
        <form [formGroup]="requestForm" (ngSubmit)="submitRequest()" class="request-form">
          <mat-form-field appearance="outline">
            <mat-label>Montant demandé</mat-label>
            <input matInput type="number" min="1" formControlName="amountRequested" required>
            <mat-error *ngIf="hasFieldError('amountRequested')">{{ fieldError('amountRequested') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-row">
            <mat-label>Motif</mat-label>
            <textarea matInput rows="2" formControlName="reason" required maxlength="250"></textarea>
            <mat-hint align="end">{{ requestForm.controls.reason.value.length }} / 250</mat-hint>
            <mat-error *ngIf="hasFieldError('reason')">{{ fieldError('reason') }}</mat-error>
          </mat-form-field>

          <div class="form-actions full-row">
            <button mat-flat-button color="primary" type="submit" [disabled]="requestForm.invalid || submitting">
              {{ submitting ? 'Envoi en cours...' : 'Soumettre la demande' }}
            </button>
          </div>

          <div class="form-feedback full-row">
            <p class="success-message" *ngIf="successMessage">{{ successMessage }}</p>
            <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>
          </div>
        </form>
      </mat-card>

      <div *ngIf="loading" class="loading-wrap" aria-label="Chargement des prêts">
        <app-loading-skeleton [lines]="6"></app-loading-skeleton>
      </div>

      <mat-card class="table-card" *ngIf="!loading">
        <h3>Historique des prêts</h3>

        <mat-form-field appearance="outline" class="search-field">
          <mat-label>Rechercher</mat-label>
          <input matInput [value]="searchTerm" (input)="onSearchInput($event)" placeholder="ID, statut, montant...">
        </mat-form-field>

        <app-empty-state
          *ngIf="isTableEmpty"
          title="Aucun prêt trouvé"
          description="L'historique apparaîtra ici après vos premières demandes."
        ></app-empty-state>

        <div class="table-scroll" *ngIf="!isTableEmpty">
          <table mat-table [dataSource]="dataSource" matSort>
            <ng-container matColumnDef="id">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>#</th>
              <td mat-cell *matCellDef="let loan">{{ loan.id }}</td>
            </ng-container>

            <ng-container matColumnDef="amountRequested">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Demandé</th>
              <td mat-cell *matCellDef="let loan">{{ loan.amountRequested | fcfaCurrency }}</td>
            </ng-container>

            <ng-container matColumnDef="amountApproved">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Approuvé</th>
              <td mat-cell *matCellDef="let loan">{{ loan.amountApproved ? (loan.amountApproved | fcfaCurrency) : '-' }}</td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Statut</th>
              <td mat-cell *matCellDef="let loan">{{ toFrenchStatus(loan.status) }}</td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
          </table>
        </div>

        <mat-paginator *ngIf="!isTableEmpty" [pageSize]="8" [pageSizeOptions]="[5, 8, 15]" showFirstLastButtons></mat-paginator>
      </mat-card>
    </section>
  `,
  styles: [
    `
      .request-form {
        display: grid;
        gap: 0.9rem;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      }

      .full-row {
        grid-column: 1 / -1;
      }

      .form-actions {
        display: flex;
        justify-content: flex-end;
      }

      .form-actions button {
        min-width: 220px;
      }

      .form-feedback {
        display: grid;
        gap: 0.25rem;
      }

      .loading-wrap {
        display: flex;
        justify-content: center;
        margin-top: 1rem;
      }

      .search-field {
        width: min(360px, 100%);
        margin-bottom: 0.6rem;
      }

      .table-scroll {
        overflow-x: auto;
      }

      .loans-page {
        display: grid;
        gap: 1rem;
      }

      @media (max-width: 900px) {
        .request-form {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class MemberLoansPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  readonly requestForm = this.fb.nonNullable.group({
    amountRequested: [0, [Validators.required, Validators.min(1)]],
    reason: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(250)]]
  });

  readonly displayedColumns = ['id', 'amountRequested', 'amountApproved', 'status'];
  readonly dataSource = new MatTableDataSource<Loan>([]);

  loading = false;
  submitting = false;
  errorMessage = '';
  successMessage = '';
  searchTerm = '';

  @ViewChild(MatSort) set tableSort(sort: MatSort) {
    this.dataSource.sort = sort;
  }

  @ViewChild(MatPaginator) set tablePaginator(paginator: MatPaginator) {
    this.dataSource.paginator = paginator;
  }

  constructor(private readonly loansApi: LoansApiService) {
    this.dataSource.sortingDataAccessor = (loan, column) => {
      switch (column) {
        case 'id':
          return loan.id;
        case 'amountRequested':
          return Number(loan.amountRequested ?? 0);
        case 'amountApproved':
          return Number(loan.amountApproved ?? 0);
        case 'status':
          return this.toFrenchStatus(loan.status).toLowerCase();
        default:
          return '';
      }
    };

    this.dataSource.filterPredicate = (loan, filter) => {
      const haystack = `${loan.id} ${loan.amountRequested} ${loan.amountApproved ?? ''} ${loan.status} ${this.toFrenchStatus(loan.status)}`.toLowerCase();
      return haystack.includes(filter);
    };
  }

  ngOnInit(): void {
    this.loadLoans();
  }

  get isTableEmpty(): boolean {
    return this.dataSource.filteredData.length === 0;
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.searchTerm = value;
    this.applySearchFilter();
  }

  submitRequest(): void {
    if (this.requestForm.invalid || this.submitting) {
      this.requestForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const { amountRequested, reason } = this.requestForm.getRawValue();

    this.loansApi
      .requestLoan(amountRequested, reason)
      .pipe(
        finalize(() => {
          this.submitting = false;
        })
      )
      .subscribe({
        next: () => {
          this.successMessage = 'Demande envoyée avec succès.';
          this.requestForm.reset({ amountRequested: 0, reason: '' });
          this.loadLoans();
        },
        error: () => {
          this.errorMessage = 'Échec de la demande de prêt.';
        }
      });
  }

  hasFieldError(controlName: 'amountRequested' | 'reason'): boolean {
    const control = this.requestForm.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  fieldError(controlName: 'amountRequested' | 'reason'): string {
    const control = this.requestForm.get(controlName);

    if (!control?.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'Ce champ est obligatoire.';
    }

    if (control.errors['min']) {
      return 'Le montant doit être supérieur à 0.';
    }

    if (control.errors['minlength']) {
      return 'Le motif doit contenir au moins 3 caractères.';
    }

    if (control.errors['maxlength']) {
      return 'Le motif ne doit pas dépasser 250 caractères.';
    }

    return 'Valeur invalide.';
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

    this.loansApi
      .listLoans()
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (loans) => {
          this.dataSource.data = [...loans].sort((a, b) => b.id - a.id);
          this.applySearchFilter();
        },
        error: () => {
          this.errorMessage = 'Impossible de charger les prêts.';
        }
      });
  }

  private applySearchFilter(): void {
    this.dataSource.filter = this.searchTerm.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }
}
