import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { startWith } from 'rxjs';
import { Movement } from '../../../core/models/domain.model';
import { MovementsApiService } from '../../../core/services/movements-api.service';
import { FcfaCurrencyPipe } from '../../../shared/pipes/fcfa-currency.pipe';

@Component({
  selector: 'app-member-statement-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    MatProgressSpinnerModule,
    FcfaCurrencyPipe
  ],
  template: `
    <section class="page-shell">
      <h2>Mes mouvements</h2>

      <mat-card>
        <form [formGroup]="filters" class="filters-grid">
          <mat-form-field appearance="outline">
            <mat-label>Type</mat-label>
            <mat-select formControlName="type">
              <mat-option value="ALL">Tous</mat-option>
              <mat-option value="ENTRY">Entrée</mat-option>
              <mat-option value="EXIT">Sortie</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Contexte</mat-label>
            <mat-select formControlName="context">
              <mat-option value="ALL">Tous</mat-option>
              <mat-option value="ORDINARY">Ordinaire</mat-option>
              <mat-option value="EXCEPTIONAL">Exceptionnel</mat-option>
              <mat-option value="LOAN">Prêt</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Date min</mat-label>
            <input matInput type="date" formControlName="dateFrom">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Date max</mat-label>
            <input matInput type="date" formControlName="dateTo">
          </mat-form-field>
        </form>
      </mat-card>

      <div *ngIf="loading" class="loading-wrap">
        <mat-spinner diameter="34"></mat-spinner>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

      <mat-card class="table-card" *ngIf="!loading">
        <table mat-table [dataSource]="filteredMovements">
          <ng-container matColumnDef="dateOperation">
            <th mat-header-cell *matHeaderCellDef>Date opération</th>
            <td mat-cell *matCellDef="let movement">{{ movement.dateOperation }}</td>
          </ng-container>

          <ng-container matColumnDef="type">
            <th mat-header-cell *matHeaderCellDef>Type</th>
            <td mat-cell *matCellDef="let movement">{{ movement.type === 'ENTRY' ? 'Entrée' : 'Sortie' }}</td>
          </ng-container>

          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef>Montant</th>
            <td mat-cell *matCellDef="let movement">{{ movement.amount | fcfaCurrency }}</td>
          </ng-container>

          <ng-container matColumnDef="context">
            <th mat-header-cell *matHeaderCellDef>Contexte</th>
            <td mat-cell *matCellDef="let movement">{{ getContextLabel(movement) }}</td>
          </ng-container>

          <ng-container matColumnDef="note">
            <th mat-header-cell *matHeaderCellDef>Note</th>
            <td mat-cell *matCellDef="let movement">{{ movement.note || '-' }}</td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        </table>
      </mat-card>
    </section>
  `,
  styles: [
    `
      .filters-grid {
        display: grid;
        gap: 0.8rem;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      }

      .loading-wrap {
        display: flex;
        justify-content: center;
        margin-top: 1rem;
      }
    `
  ]
})
export class MemberStatementPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  readonly filters = this.fb.nonNullable.group({
    type: 'ALL',
    context: 'ALL',
    dateFrom: '',
    dateTo: ''
  });

  displayedColumns = ['dateOperation', 'type', 'amount', 'context', 'note'];
  movements: Movement[] = [];
  filteredMovements: Movement[] = [];
  loading = false;
  errorMessage = '';

  constructor(private readonly movementsApi: MovementsApiService) {}

  ngOnInit(): void {
    this.loadMovements();

    this.filters.valueChanges.pipe(startWith(this.filters.getRawValue())).subscribe(() => {
      this.applyFilters();
    });
  }

  getContextLabel(movement: Movement): string {
    const contextKey = this.getContextKey(movement);

    const labels: Record<string, string> = {
      ORDINARY: 'Ordinaire',
      EXCEPTIONAL: 'Exceptionnel',
      LOAN: 'Prêt',
      OTHER: 'Autre'
    };

    return labels[contextKey];
  }

  private getContextKey(movement: Movement): 'ORDINARY' | 'EXCEPTIONAL' | 'LOAN' | 'OTHER' {
    if (movement.eventOccurrence) {
      return 'ORDINARY';
    }

    if (movement.exceptionalEvent) {
      return 'EXCEPTIONAL';
    }

    if (movement.loan) {
      return 'LOAN';
    }

    return 'OTHER';
  }

  private loadMovements(): void {
    this.loading = true;
    this.errorMessage = '';

    this.movementsApi.getOwnMovements().subscribe({
      next: (movements) => {
        this.loading = false;
        this.movements = [...movements].sort((a, b) => b.dateOperation.localeCompare(a.dateOperation));
        this.applyFilters();
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Impossible de charger vos mouvements.';
      }
    });
  }

  private applyFilters(): void {
    const { type, context, dateFrom, dateTo } = this.filters.getRawValue();

    this.filteredMovements = this.movements.filter((movement) => {
      if (type !== 'ALL' && movement.type !== type) {
        return false;
      }

      const movementContext = this.getContextKey(movement);
      if (context !== 'ALL' && movementContext !== context) {
        return false;
      }

      if (dateFrom && movement.dateOperation < dateFrom) {
        return false;
      }

      if (dateTo && movement.dateOperation > dateTo) {
        return false;
      }

      return true;
    });
  }
}
