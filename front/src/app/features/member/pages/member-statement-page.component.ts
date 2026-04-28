import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { finalize, startWith } from 'rxjs';
import { Movement } from '@core/api/models/domain.model';
import { MovementsApiService } from '@core/api/services/movements-api.service';
import { DateFrPipe } from '@shared/pipes/date-fr.pipe';
import { FcfaCurrencyPipe } from '@shared/pipes/fcfa-currency.pipe';
import { EmptyStateComponent } from '@shared/ui/empty-state.component';
import { LoadingSkeletonComponent } from '@shared/ui/loading-skeleton.component';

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
    MatSortModule,
    MatPaginatorModule,
    FcfaCurrencyPipe,
    DateFrPipe,
    EmptyStateComponent,
    LoadingSkeletonComponent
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

          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Rechercher</mat-label>
            <input matInput [value]="searchTerm" (input)="onSearchInput($event)" placeholder="Montant, note, contexte...">
          </mat-form-field>
        </form>
      </mat-card>

      <div *ngIf="loading" class="loading-wrap" aria-label="Chargement de l'historique">
        <app-loading-skeleton [lines]="6"></app-loading-skeleton>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

      <mat-card class="table-card" *ngIf="!loading">
        <app-empty-state
          *ngIf="isTableEmpty"
          title="Aucun mouvement trouvé"
          description="Ajustez les filtres ou revenez plus tard."
        ></app-empty-state>

        <div class="table-scroll" *ngIf="!isTableEmpty">
          <table mat-table [dataSource]="dataSource" matSort>
            <ng-container matColumnDef="dateOperation">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Date opération</th>
              <td mat-cell *matCellDef="let movement">{{ movement.dateOperation | dateFr }}</td>
            </ng-container>

            <ng-container matColumnDef="type">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Type</th>
              <td mat-cell *matCellDef="let movement">{{ movement.type === 'ENTRY' ? 'Entrée' : 'Sortie' }}</td>
            </ng-container>

            <ng-container matColumnDef="amount">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Montant</th>
              <td mat-cell *matCellDef="let movement">{{ movement.amount | fcfaCurrency }}</td>
            </ng-container>

            <ng-container matColumnDef="context">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Contexte</th>
              <td mat-cell *matCellDef="let movement">{{ getContextLabel(movement) }}</td>
            </ng-container>

            <ng-container matColumnDef="note">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Note</th>
              <td mat-cell *matCellDef="let movement">{{ movement.note || '-' }}</td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
          </table>
        </div>

        <mat-paginator *ngIf="!isTableEmpty" [pageSize]="10" [pageSizeOptions]="[5, 10, 20]" showFirstLastButtons></mat-paginator>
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

      .search-field {
        grid-column: 1 / -1;
      }

      .loading-wrap {
        display: flex;
        justify-content: center;
        margin-top: 1rem;
      }

      .table-scroll {
        overflow-x: auto;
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

  readonly displayedColumns = ['dateOperation', 'type', 'amount', 'context', 'note'];

  readonly dataSource = new MatTableDataSource<Movement>([]);
  movements: Movement[] = [];
  loading = false;
  errorMessage = '';
  searchTerm = '';

  @ViewChild(MatSort) set tableSort(sort: MatSort) {
    this.dataSource.sort = sort;
  }

  @ViewChild(MatPaginator) set tablePaginator(paginator: MatPaginator) {
    this.dataSource.paginator = paginator;
  }

  constructor(private readonly movementsApi: MovementsApiService) {
    this.dataSource.sortingDataAccessor = (movement, property) => {
      switch (property) {
        case 'dateOperation':
          return movement.dateOperation;
        case 'amount':
          return Number(movement.amount ?? 0);
        case 'context':
          return this.getContextLabel(movement).toLowerCase();
        case 'note':
          return movement.note?.toLowerCase() ?? '';
        case 'type':
          return movement.type;
        default:
          return '';
      }
    };

    this.dataSource.filterPredicate = (movement, filter) => {
      const context = this.getContextLabel(movement);
      const haystack = `${movement.dateOperation} ${movement.type} ${movement.amount} ${context} ${movement.note ?? ''}`.toLowerCase();
      return haystack.includes(filter);
    };
  }

  ngOnInit(): void {
    this.loadMovements();

    this.filters.valueChanges.pipe(startWith(this.filters.getRawValue())).subscribe(() => {
      this.applyDomainFilters();
    });
  }

  get isTableEmpty(): boolean {
    return this.dataSource.filteredData.length === 0;
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.searchTerm = value;
    this.applySearchFilter();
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

    this.movementsApi
      .getOwnMovements()
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (movements) => {
          this.movements = [...movements].sort((a, b) => b.dateOperation.localeCompare(a.dateOperation));
          this.applyDomainFilters();
        },
        error: () => {
          this.errorMessage = 'Impossible de charger vos mouvements.';
        }
      });
  }

  private applyDomainFilters(): void {
    const { type, context, dateFrom, dateTo } = this.filters.getRawValue();

    const domainFiltered = this.movements.filter((movement) => {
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

    this.dataSource.data = domainFiltered;
    this.applySearchFilter();
  }

  private applySearchFilter(): void {
    this.dataSource.filter = this.searchTerm.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }
}
