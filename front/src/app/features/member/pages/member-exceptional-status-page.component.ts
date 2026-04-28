import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { finalize, forkJoin, of, switchMap } from 'rxjs';
import { EventsApiService } from '@core/api/services/events-api.service';
import { ReportsApiService } from '@core/api/services/reports-api.service';
import { ExceptionalEventStatusReport } from '@core/api/models/domain.model';
import { FcfaCurrencyPipe } from '@shared/pipes/fcfa-currency.pipe';
import { EmptyStateComponent } from '@shared/ui/empty-state.component';
import { LoadingSkeletonComponent } from '@shared/ui/loading-skeleton.component';

interface ExceptionalRow {
  eventName: string;
  paid: string;
  expected: string;
  due: string;
  credit: string;
}

@Component({
  selector: 'app-member-exceptional-status-page',
  standalone: true,
  imports: [
    CommonModule,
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
    <section class="page-shell">
      <h2>Statut des événements exceptionnels</h2>

      <div *ngIf="loading" class="loading-wrap" aria-label="Chargement du statut exceptionnel">
        <app-loading-skeleton [lines]="6"></app-loading-skeleton>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

      <mat-card *ngIf="!loading" class="table-card">
        <mat-form-field appearance="outline" class="search-field">
          <mat-label>Rechercher</mat-label>
          <input matInput [value]="searchTerm" (input)="onSearchInput($event)" placeholder="Nom événement...">
        </mat-form-field>

        <app-empty-state
          *ngIf="isTableEmpty"
          title="Aucun événement trouvé"
          description="Ajustez votre recherche ou revenez plus tard."
        ></app-empty-state>

        <div class="table-scroll" *ngIf="!isTableEmpty">
          <table mat-table [dataSource]="dataSource" matSort>
            <ng-container matColumnDef="eventName">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Événement</th>
              <td mat-cell *matCellDef="let row">{{ row.eventName }}</td>
            </ng-container>

            <ng-container matColumnDef="paid">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Payé</th>
              <td mat-cell *matCellDef="let row">{{ row.paid | fcfaCurrency }}</td>
            </ng-container>

            <ng-container matColumnDef="expected">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Attendu</th>
              <td mat-cell *matCellDef="let row">{{ row.expected | fcfaCurrency }}</td>
            </ng-container>

            <ng-container matColumnDef="due">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Dû</th>
              <td mat-cell *matCellDef="let row">{{ row.due | fcfaCurrency }}</td>
            </ng-container>

            <ng-container matColumnDef="credit">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Reliquat</th>
              <td mat-cell *matCellDef="let row">{{ row.credit | fcfaCurrency }}</td>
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
    `
  ]
})
export class MemberExceptionalStatusPageComponent implements OnInit {
  readonly displayedColumns = ['eventName', 'paid', 'expected', 'due', 'credit'];
  readonly dataSource = new MatTableDataSource<ExceptionalRow>([]);

  loading = false;
  errorMessage = '';
  searchTerm = '';

  @ViewChild(MatSort) set tableSort(sort: MatSort) {
    this.dataSource.sort = sort;
  }

  @ViewChild(MatPaginator) set tablePaginator(paginator: MatPaginator) {
    this.dataSource.paginator = paginator;
  }

  constructor(private readonly eventsApi: EventsApiService, private readonly reportsApi: ReportsApiService) {
    this.dataSource.sortingDataAccessor = (row, column) => {
      switch (column) {
        case 'eventName':
          return row.eventName.toLowerCase();
        case 'paid':
          return Number(row.paid ?? 0);
        case 'expected':
          return Number(row.expected ?? 0);
        case 'due':
          return Number(row.due ?? 0);
        case 'credit':
          return Number(row.credit ?? 0);
        default:
          return '';
      }
    };

    this.dataSource.filterPredicate = (row, filter) => {
      const haystack = `${row.eventName} ${row.paid} ${row.expected} ${row.due} ${row.credit}`.toLowerCase();
      return haystack.includes(filter);
    };
  }

  ngOnInit(): void {
    this.loading = true;

    this.eventsApi
      .getExceptionalEvents()
      .pipe(
        switchMap((events) => {
          if (!events.length) {
            return of([] as ExceptionalEventStatusReport[]);
          }

          return forkJoin(events.map((event) => this.reportsApi.getExceptionalEventStatus(event.id)));
        }),
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (reports) => {
          this.dataSource.data = reports
            .map((report) => {
              const memberStatus = Array.isArray(report.members) ? report.members[0] : undefined;

              return {
                eventName: report.eventName,
                paid: memberStatus?.paidAmount ?? '0',
                expected: report.expectedPerMember,
                due: memberStatus?.dueAmount ?? report.expectedPerMember,
                credit: memberStatus?.creditAmount ?? '0'
              };
            })
            .sort((a, b) => a.eventName.localeCompare(b.eventName));

          this.applySearchFilter();
        },
        error: () => {
          this.errorMessage = 'Impossible de charger le statut exceptionnel.';
        }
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

  private applySearchFilter(): void {
    this.dataSource.filter = this.searchTerm.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }
}
