import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { finalize, forkJoin, map, of, switchMap } from 'rxjs';
import { EventsApiService } from '@core/api/services/events-api.service';
import { ReportsApiService } from '@core/api/services/reports-api.service';
import { MovementsApiService } from '@core/api/services/movements-api.service';
import {
  ExceptionalEventStatusReport,
  Movement,
  OccurrenceStatusReport
} from '@core/api/models/domain.model';
import { DateFrPipe } from '@shared/pipes/date-fr.pipe';
import { FcfaCurrencyPipe } from '@shared/pipes/fcfa-currency.pipe';
import { EmptyStateComponent } from '@shared/ui/empty-state.component';
import { LoadingSkeletonComponent } from '@shared/ui/loading-skeleton.component';

interface RecentMovementRow {
  dateOperation: string;
  typeLabel: string;
  contextLabel: string;
  amount: string;
  note: string;
}

interface OccurrenceSummaryRow {
  dateOccurrence: string;
  paid: number;
  expected: string;
  due: number;
  aJour: boolean;
}

@Component({
  selector: 'app-member-dashboard-page',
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
    DateFrPipe,
    EmptyStateComponent,
    LoadingSkeletonComponent
  ],
  template: `
    <section class="page-shell page-shell--wide">
      <header class="dashboard-head">
        <h2>Dashboard membre</h2>
        <p>Vue d'ensemble de vos contributions, statuts et mouvements récents.</p>
      </header>

      <div *ngIf="loading" class="loading-wrap" aria-label="Chargement du dashboard membre">
        <app-loading-skeleton [lines]="8"></app-loading-skeleton>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

      <div class="kpi-grid" *ngIf="!loading">
        <mat-card class="kpi-card dashboard-panel-card">
          <p class="kpi-label">Total contributions</p>
          <p class="kpi-value">{{ totalContributions | fcfaCurrency }}</p>
          <p class="kpi-subtitle">Ordinaire + exceptionnel</p>
        </mat-card>

        <mat-card class="kpi-card dashboard-panel-card">
          <p class="kpi-label">Reliquat</p>
          <p class="kpi-value">{{ exceptionalCredit | fcfaCurrency }}</p>
          <p class="kpi-subtitle">Crédit cumulé des événements exceptionnels</p>
        </mat-card>

        <mat-card class="kpi-card dashboard-panel-card">
          <p class="kpi-label">Statut cotisations</p>
          <p class="kpi-value is-badge" [class.is-positive]="isMemberUpToDate" [class.is-negative]="!isMemberUpToDate">
            {{ isMemberUpToDate ? 'À jour' : 'En retard' }}
          </p>
          <p class="kpi-subtitle">{{ occurrenceUpToDate }} occurrence(s) à jour sur {{ occurrenceTotal }}</p>
        </mat-card>
      </div>

      <div class="dashboard-grid" *ngIf="!loading">
        <mat-card class="table-card recent-movements-card dashboard-panel-card">
          <div class="card-head">
            <h3>Mouvements récents</h3>
            <p>Vos 6 dernières opérations enregistrées.</p>
          </div>

          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Filtrer les mouvements</mat-label>
            <input matInput [value]="recentSearchTerm" (input)="onRecentSearchInput($event)" placeholder="Date, type, contexte...">
          </mat-form-field>

          <app-empty-state
            *ngIf="isRecentTableEmpty"
            title="Aucun mouvement récent"
            description="Vos futures opérations apparaîtront ici."
          ></app-empty-state>

          <div class="table-scroll" *ngIf="!isRecentTableEmpty">
            <table mat-table [dataSource]="recentDataSource" matSort #recentSort="matSort">
              <ng-container matColumnDef="dateOperation">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
                <td mat-cell *matCellDef="let movement">{{ movement.dateOperation | dateFr }}</td>
              </ng-container>

              <ng-container matColumnDef="typeLabel">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Type</th>
                <td mat-cell *matCellDef="let movement">{{ movement.typeLabel }}</td>
              </ng-container>

              <ng-container matColumnDef="contextLabel">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Contexte</th>
                <td mat-cell *matCellDef="let movement">{{ movement.contextLabel }}</td>
              </ng-container>

              <ng-container matColumnDef="amount">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Montant</th>
                <td mat-cell *matCellDef="let movement">{{ movement.amount | fcfaCurrency }}</td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="recentMovementColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: recentMovementColumns"></tr>
            </table>
          </div>

          <mat-paginator
            *ngIf="!isRecentTableEmpty"
            #recentPaginator
            [pageSize]="5"
            [pageSizeOptions]="[5, 10]"
            showFirstLastButtons
          ></mat-paginator>
        </mat-card>

        <mat-card class="table-card occurrence-summary-card dashboard-panel-card">
          <div class="card-head">
            <h3>Résumé des occurrences</h3>
            <p>Suivi des dernières occurrences ordinaires.</p>
          </div>

          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Filtrer les occurrences</mat-label>
            <input matInput [value]="occurrenceSearchTerm" (input)="onOccurrenceSearchInput($event)" placeholder="Date ou statut...">
          </mat-form-field>

          <app-empty-state
            *ngIf="isOccurrenceTableEmpty"
            title="Aucune occurrence disponible"
            description="Les prochaines occurrences seront affichées ici."
          ></app-empty-state>

          <div class="table-scroll" *ngIf="!isOccurrenceTableEmpty">
            <table mat-table [dataSource]="occurrenceDataSource" matSort #occurrenceSort="matSort">
              <ng-container matColumnDef="dateOccurrence">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
                <td mat-cell *matCellDef="let row">{{ row.dateOccurrence | dateFr }}</td>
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

              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Statut</th>
                <td mat-cell *matCellDef="let row">
                  <span class="status-chip" [class.is-positive]="row.aJour" [class.is-negative]="!row.aJour">
                    {{ row.aJour ? 'À jour' : 'En retard' }}
                  </span>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="occurrenceColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: occurrenceColumns"></tr>
            </table>
          </div>

          <mat-paginator
            *ngIf="!isOccurrenceTableEmpty"
            #occurrencePaginator
            [pageSize]="5"
            [pageSizeOptions]="[5, 10]"
            showFirstLastButtons
          ></mat-paginator>
        </mat-card>
      </div>
    </section>
  `,
  styles: [
    `
      .dashboard-head p {
        margin: 0 0 1rem;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 1rem;
        margin-bottom: 1rem;
      }

      .kpi-card {
        min-height: 176px;
      }

      .kpi-label {
        margin: 0;
        color: #64748b;
        font-size: 0.78rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        font-weight: 600;
      }

      .kpi-value {
        margin: 0.45rem 0 0;
        font-size: clamp(1.36rem, 2vw, 1.8rem);
        font-weight: 700;
        color: #0f172a;
      }

      .kpi-subtitle {
        margin: 0.5rem 0 0;
        color: #475569;
        font-size: 0.85rem;
      }

      .kpi-value.is-badge {
        display: inline-flex;
        align-items: center;
        border-radius: 999px;
        padding: 0.24rem 0.72rem;
        font-size: 0.95rem;
      }

      .kpi-value.is-badge.is-positive {
        background: rgba(15, 118, 110, 0.14);
        color: #0f766e;
      }

      .kpi-value.is-badge.is-negative {
        background: rgba(180, 35, 24, 0.12);
        color: #b42318;
      }

      .dashboard-grid {
        display: grid;
        grid-template-columns: 2fr 1.6fr;
        gap: 1rem;
      }

      .recent-movements-card,
      .occurrence-summary-card {
        display: grid;
        align-content: start;
        gap: 0.25rem;
      }

      .card-head h3 {
        margin: 0;
      }

      .card-head p {
        margin: 0.28rem 0 0.8rem;
        font-size: 0.87rem;
        color: #64748b;
      }

      .search-field {
        width: 100%;
        margin-bottom: 0.6rem;
      }

      .recent-movements-card,
      .occurrence-summary-card {
        padding: 1rem;
      }

      .table-scroll {
        overflow-x: auto;
      }

      @media (max-width: 1320px) {
        .dashboard-grid {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class MemberDashboardPageComponent implements OnInit {
  loading = false;
  errorMessage = '';

  occurrenceReports: OccurrenceStatusReport[] = [];
  exceptionalReports: ExceptionalEventStatusReport[] = [];

  occurrenceTotal = 0;
  occurrenceUpToDate = 0;
  occurrenceDue = 0;
  exceptionalCredit = 0;
  totalContributions = 0;

  readonly recentMovementColumns = ['dateOperation', 'typeLabel', 'contextLabel', 'amount'];
  readonly occurrenceColumns = ['dateOccurrence', 'paid', 'expected', 'due', 'status'];

  readonly recentDataSource = new MatTableDataSource<RecentMovementRow>([]);
  readonly occurrenceDataSource = new MatTableDataSource<OccurrenceSummaryRow>([]);

  recentSearchTerm = '';
  occurrenceSearchTerm = '';

  @ViewChild('recentSort') set recentSort(sort: MatSort) {
    this.recentDataSource.sort = sort;
  }

  @ViewChild('recentPaginator') set recentPaginator(paginator: MatPaginator) {
    this.recentDataSource.paginator = paginator;
  }

  @ViewChild('occurrenceSort') set occurrenceSort(sort: MatSort) {
    this.occurrenceDataSource.sort = sort;
  }

  @ViewChild('occurrencePaginator') set occurrencePaginator(paginator: MatPaginator) {
    this.occurrenceDataSource.paginator = paginator;
  }

  constructor(
    private readonly eventsApi: EventsApiService,
    private readonly reportsApi: ReportsApiService,
    private readonly movementsApi: MovementsApiService
  ) {
    this.recentDataSource.sortingDataAccessor = (row, column) => {
      switch (column) {
        case 'dateOperation':
          return row.dateOperation;
        case 'typeLabel':
          return row.typeLabel.toLowerCase();
        case 'contextLabel':
          return row.contextLabel.toLowerCase();
        case 'amount':
          return Number(row.amount ?? 0);
        default:
          return '';
      }
    };

    this.recentDataSource.filterPredicate = (row, filter) => {
      const haystack = `${row.dateOperation} ${row.typeLabel} ${row.contextLabel} ${row.amount} ${row.note}`.toLowerCase();
      return haystack.includes(filter);
    };

    this.occurrenceDataSource.sortingDataAccessor = (row, column) => {
      switch (column) {
        case 'dateOccurrence':
          return row.dateOccurrence;
        case 'paid':
          return row.paid;
        case 'expected':
          return Number(row.expected ?? 0);
        case 'due':
          return row.due;
        case 'status':
          return row.aJour ? 1 : 0;
        default:
          return '';
      }
    };

    this.occurrenceDataSource.filterPredicate = (row, filter) => {
      const haystack = `${row.dateOccurrence} ${row.paid} ${row.expected} ${row.due} ${row.aJour ? 'a jour oui' : 'en retard non'}`.toLowerCase();
      return haystack.includes(filter);
    };
  }

  ngOnInit(): void {
    this.load();
  }

  get isMemberUpToDate(): boolean {
    if (!this.occurrenceTotal) {
      return true;
    }

    return this.occurrenceDue <= 0;
  }

  get isRecentTableEmpty(): boolean {
    return this.recentDataSource.filteredData.length === 0;
  }

  get isOccurrenceTableEmpty(): boolean {
    return this.occurrenceDataSource.filteredData.length === 0;
  }

  onRecentSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.recentSearchTerm = value;
    this.applyRecentFilter();
  }

  onOccurrenceSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.occurrenceSearchTerm = value;
    this.applyOccurrenceFilter();
  }

  private load(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      occurrences: this.eventsApi.getOccurrences(),
      exceptionalEvents: this.eventsApi.getExceptionalEvents(),
      movements: this.movementsApi.getOwnMovements()
    })
      .pipe(
        switchMap(({ occurrences, exceptionalEvents, movements }) => {
          const recentOccurrences = [...occurrences]
            .sort((a, b) => b.dateOccurrence.localeCompare(a.dateOccurrence))
            .slice(0, 8);

          const occurrenceRequests = recentOccurrences.length
            ? forkJoin(recentOccurrences.map((occurrence) => this.reportsApi.getOccurrenceStatus(occurrence.id)))
            : of([] as OccurrenceStatusReport[]);

          const exceptionalRequests = exceptionalEvents.length
            ? forkJoin(exceptionalEvents.map((event) => this.reportsApi.getExceptionalEventStatus(event.id)))
            : of([] as ExceptionalEventStatusReport[]);

          return forkJoin({ occurrenceReports: occurrenceRequests, exceptionalReports: exceptionalRequests }).pipe(
            map(({ occurrenceReports, exceptionalReports }) => ({ occurrenceReports, exceptionalReports, movements }))
          );
        }),
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: ({ occurrenceReports, exceptionalReports, movements }) => {
          this.occurrenceReports = occurrenceReports;
          this.exceptionalReports = exceptionalReports;

          const recentRows = this.toRecentMovements(movements);
          this.recentDataSource.data = recentRows;
          this.applyRecentFilter();

          const occurrenceRows = this.toOccurrenceRows(occurrenceReports);
          this.occurrenceDataSource.data = occurrenceRows;
          this.applyOccurrenceFilter();

          this.occurrenceTotal = occurrenceReports.length;
          this.occurrenceUpToDate = occurrenceReports.filter((report) => this.currentOccurrenceAJour(report)).length;
          this.occurrenceDue = occurrenceReports.reduce((sum, report) => sum + this.currentOccurrenceDue(report), 0);

          const ordinaryPaid = occurrenceReports.reduce((sum, report) => sum + this.currentOccurrencePaid(report), 0);
          const exceptionalPaid = exceptionalReports.reduce((sum, report) => sum + this.currentExceptionalPaid(report), 0);
          this.totalContributions = ordinaryPaid + exceptionalPaid;
          this.exceptionalCredit = exceptionalReports.reduce((sum, report) => sum + this.currentExceptionalCredit(report), 0);
        },
        error: () => {
          this.errorMessage = 'Impossible de charger le tableau de bord membre.';
        }
      });
  }

  private applyRecentFilter(): void {
    this.recentDataSource.filter = this.recentSearchTerm.trim().toLowerCase();
    this.recentDataSource.paginator?.firstPage();
  }

  private applyOccurrenceFilter(): void {
    this.occurrenceDataSource.filter = this.occurrenceSearchTerm.trim().toLowerCase();
    this.occurrenceDataSource.paginator?.firstPage();
  }

  private currentOccurrencePaid(report: OccurrenceStatusReport): number {
    return Number(this.firstOccurrenceMember(report)?.paidAmount ?? 0);
  }

  private currentOccurrenceDue(report: OccurrenceStatusReport): number {
    return Number(this.firstOccurrenceMember(report)?.dueAmount ?? 0);
  }

  private currentOccurrenceAJour(report: OccurrenceStatusReport): boolean {
    return Boolean(this.firstOccurrenceMember(report)?.aJour ?? false);
  }

  private currentExceptionalPaid(report: ExceptionalEventStatusReport): number {
    return Number(this.firstExceptionalMember(report)?.paidAmount ?? 0);
  }

  private currentExceptionalCredit(report: ExceptionalEventStatusReport): number {
    return Number(this.firstExceptionalMember(report)?.creditAmount ?? 0);
  }

  private firstOccurrenceMember(report: OccurrenceStatusReport) {
    return Array.isArray(report.members) ? report.members[0] : undefined;
  }

  private firstExceptionalMember(report: ExceptionalEventStatusReport) {
    return Array.isArray(report.members) ? report.members[0] : undefined;
  }

  private toRecentMovements(movements: Movement[]): RecentMovementRow[] {
    return [...movements]
      .sort((a, b) => b.dateOperation.localeCompare(a.dateOperation))
      .slice(0, 12)
      .map((movement) => ({
        dateOperation: movement.dateOperation,
        typeLabel: movement.type === 'ENTRY' ? 'Entrée' : 'Sortie',
        contextLabel: this.getMovementContextLabel(movement),
        amount: movement.amount,
        note: movement.note ?? ''
      }));
  }

  private toOccurrenceRows(reports: OccurrenceStatusReport[]): OccurrenceSummaryRow[] {
    return reports.map((report) => ({
      dateOccurrence: report.dateOccurrence,
      paid: this.currentOccurrencePaid(report),
      expected: report.expectedPerMember,
      due: this.currentOccurrenceDue(report),
      aJour: this.currentOccurrenceAJour(report)
    }));
  }

  private getMovementContextLabel(movement: Movement): string {
    if (movement.eventOccurrence) {
      return 'Ordinaire';
    }

    if (movement.exceptionalEvent) {
      return 'Exceptionnel';
    }

    if (movement.loan) {
      return 'Prêt';
    }

    return 'Autre';
  }
}
