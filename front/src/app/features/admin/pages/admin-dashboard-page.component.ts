import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { finalize, forkJoin, of, switchMap } from 'rxjs';
import { EventsApiService } from '@core/api/services/events-api.service';
import { MembersApiService } from '@core/api/services/members-api.service';
import { ReportsApiService } from '@core/api/services/reports-api.service';
import {
  BalanceSummary,
  ExceptionalEventStatusReport,
  Member
} from '@core/api/models/domain.model';
import { FcfaCurrencyPipe } from '@shared/pipes/fcfa-currency.pipe';
import { EmptyStateComponent } from '@shared/ui/empty-state.component';
import { LoadingSkeletonComponent } from '@shared/ui/loading-skeleton.component';

interface ExceptionalSummaryRow {
  eventName: string;
  status: string;
  expectedTotal: string;
  paidTotal: string;
  dueTotal: string;
}

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    FcfaCurrencyPipe,
    EmptyStateComponent,
    LoadingSkeletonComponent
  ],
  template: `
    <section class="page-shell page-shell--wide">
      <header class="dashboard-head">
        <h2>Dashboard administration</h2>
        <p>Pilotage des soldes, événements exceptionnels et actions opérationnelles.</p>
      </header>

      <div *ngIf="loading" class="loading-wrap" aria-label="Chargement du dashboard admin">
        <app-loading-skeleton [lines]="8"></app-loading-skeleton>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

      <div class="kpi-grid" *ngIf="!loading">
        <mat-card class="kpi-main-card dashboard-panel-card">
          <p class="kpi-label">Solde global</p>
          <p class="kpi-main-value">{{ globalBalance.balance | fcfaCurrency }}</p>
          <div class="kpi-inline-values">
            <span>Entrées: <strong>{{ globalBalance.entries | fcfaCurrency }}</strong></span>
            <span>Sorties: <strong>{{ globalBalance.exits | fcfaCurrency }}</strong></span>
          </div>
        </mat-card>

        <mat-card class="kpi-card dashboard-panel-card" *ngFor="let category of categoryOrder">
          <p class="kpi-label">{{ categoryLabels[category] }}</p>
          <p class="kpi-value">{{ categoryBalances[category]?.balance ?? '0' | fcfaCurrency }}</p>
          <p class="kpi-subtitle">Entrées {{ categoryBalances[category]?.entries ?? '0' | fcfaCurrency }}</p>
        </mat-card>
      </div>

      <div class="dashboard-grid" *ngIf="!loading">
        <mat-card class="table-card exceptional-summary-card dashboard-panel-card">
          <div class="card-head">
            <h3>Synthèse événements exceptionnels</h3>
            <p>Montants attendus, encaissés et restants par événement.</p>
          </div>

          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Rechercher un événement</mat-label>
            <input matInput [value]="exceptionalSearchTerm" (input)="onExceptionalSearchInput($event)" placeholder="Nom, statut...">
          </mat-form-field>

          <app-empty-state
            *ngIf="isExceptionalTableEmpty"
            title="Aucun événement exceptionnel"
            description="Créez ou ouvrez un événement pour afficher la synthèse."
          ></app-empty-state>

          <div class="table-scroll" *ngIf="!isExceptionalTableEmpty">
            <table mat-table [dataSource]="exceptionalDataSource" matSort>
              <ng-container matColumnDef="eventName">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Événement</th>
                <td mat-cell *matCellDef="let row">{{ row.eventName }}</td>
              </ng-container>

              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Statut</th>
                <td mat-cell *matCellDef="let row">{{ toFrenchStatus(row.status) }}</td>
              </ng-container>

              <ng-container matColumnDef="expectedTotal">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Attendu</th>
                <td mat-cell *matCellDef="let row">{{ row.expectedTotal | fcfaCurrency }}</td>
              </ng-container>

              <ng-container matColumnDef="paidTotal">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Payé</th>
                <td mat-cell *matCellDef="let row">{{ row.paidTotal | fcfaCurrency }}</td>
              </ng-container>

              <ng-container matColumnDef="dueTotal">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Reste dû</th>
                <td mat-cell *matCellDef="let row">{{ row.dueTotal | fcfaCurrency }}</td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="exceptionalColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: exceptionalColumns"></tr>
            </table>
          </div>

          <mat-paginator *ngIf="!isExceptionalTableEmpty" [pageSize]="8" [pageSizeOptions]="[5, 8, 15]" showFirstLastButtons></mat-paginator>
        </mat-card>

        <div class="side-column">
          <mat-card class="quick-actions-card dashboard-panel-card">
            <div class="card-head">
              <h3>Actions rapides</h3>
              <p>Raccourcis des opérations quotidiennes.</p>
            </div>

            <div class="quick-actions-list">
              <a mat-flat-button color="primary" routerLink="/admin/movements">Saisie de mouvements</a>
              <a mat-stroked-button color="primary" routerLink="/admin/cash-out">Décaissement exceptionnel</a>
              <a mat-stroked-button color="primary" routerLink="/admin/manage">Gestion & API</a>
            </div>
          </mat-card>

          <mat-card class="member-card dashboard-panel-card">
            <div class="card-head">
              <h3>Solde par membre</h3>
              <p>Consultation ciblée du bilan individuel.</p>
            </div>

            <mat-form-field appearance="outline">
              <mat-label>Membre</mat-label>
              <mat-select [formControl]="selectedMemberId">
                <mat-option *ngFor="let member of members" [value]="member.id">{{ member.name }}</mat-option>
              </mat-select>
            </mat-form-field>

            <app-empty-state
              *ngIf="!memberBalance"
              title="Aucun membre sélectionné"
              description="Sélectionnez un membre pour afficher son solde."
            ></app-empty-state>

            <div class="member-balance" *ngIf="memberBalance">
              <p><span>Entrées</span><strong>{{ memberBalance.entries | fcfaCurrency }}</strong></p>
              <p><span>Sorties</span><strong>{{ memberBalance.exits | fcfaCurrency }}</strong></p>
              <p><span>Solde</span><strong>{{ memberBalance.balance | fcfaCurrency }}</strong></p>
            </div>
          </mat-card>
        </div>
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
        grid-template-columns: 1.4fr repeat(3, minmax(180px, 1fr));
        gap: 1rem;
        margin-bottom: 1rem;
      }

      .kpi-main-card,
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

      .kpi-main-value,
      .kpi-value {
        margin: 0.48rem 0 0;
        font-size: clamp(1.3rem, 1.9vw, 1.75rem);
        font-weight: 700;
        color: #0f172a;
      }

      .kpi-inline-values {
        display: flex;
        flex-wrap: wrap;
        gap: 0.8rem;
        margin-top: 0.68rem;
        color: #334155;
        font-size: 0.86rem;
      }

      .kpi-subtitle {
        margin: 0.45rem 0 0;
        font-size: 0.84rem;
        color: #64748b;
      }

      .dashboard-grid {
        display: grid;
        grid-template-columns: 2fr 1.1fr;
        gap: 1rem;
      }

      .card-head h3 {
        margin: 0;
      }

      .card-head p {
        margin: 0.26rem 0 0.9rem;
        font-size: 0.87rem;
        color: #64748b;
      }

      .search-field {
        width: 100%;
        margin-bottom: 0.6rem;
      }

      .table-scroll {
        overflow-x: auto;
      }

      .exceptional-summary-card {
        display: grid;
        align-content: start;
        gap: 0.25rem;
      }

      .side-column {
        display: grid;
        gap: 1rem;
      }

      .quick-actions-list {
        display: grid;
        gap: 0.55rem;
      }

      .quick-actions-list a {
        justify-content: center;
      }

      .member-balance {
        display: grid;
        gap: 0.45rem;
      }

      .member-balance p {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.52rem 0.7rem;
        border: 1px solid rgba(15, 23, 42, 0.12);
        border-radius: 10px;
        background: rgba(248, 250, 252, 0.76);
      }

      .member-balance span {
        color: #334155;
      }

      .member-balance strong {
        color: #0f172a;
      }

      @media (max-width: 1220px) {
        .kpi-grid {
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        }
      }

      @media (max-width: 1320px) {
        .dashboard-grid {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class AdminDashboardPageComponent implements OnInit {
  loading = false;
  errorMessage = '';

  members: Member[] = [];
  selectedMemberId = new FormControl<number | null>(null);

  globalBalance: BalanceSummary = { entries: '0', exits: '0', balance: '0' };
  categoryBalances: Record<string, BalanceSummary> = {};
  memberBalance: BalanceSummary | null = null;

  readonly exceptionalDataSource = new MatTableDataSource<ExceptionalSummaryRow>([]);
  exceptionalSearchTerm = '';

  readonly categoryOrder = ['ORDINARY', 'EXCEPTIONAL', 'LOAN'];
  readonly categoryLabels: Record<string, string> = {
    ORDINARY: 'Solde ordinaire',
    EXCEPTIONAL: 'Solde exceptionnel',
    LOAN: 'Solde prêts'
  };
  readonly exceptionalColumns = ['eventName', 'status', 'expectedTotal', 'paidTotal', 'dueTotal'];

  @ViewChild(MatSort) set tableSort(sort: MatSort) {
    this.exceptionalDataSource.sort = sort;
  }

  @ViewChild(MatPaginator) set tablePaginator(paginator: MatPaginator) {
    this.exceptionalDataSource.paginator = paginator;
  }

  constructor(
    private readonly reportsApi: ReportsApiService,
    private readonly membersApi: MembersApiService,
    private readonly eventsApi: EventsApiService
  ) {
    this.exceptionalDataSource.sortingDataAccessor = (row, column) => {
      switch (column) {
        case 'eventName':
          return row.eventName.toLowerCase();
        case 'status':
          return this.toFrenchStatus(row.status).toLowerCase();
        case 'expectedTotal':
          return Number(row.expectedTotal ?? 0);
        case 'paidTotal':
          return Number(row.paidTotal ?? 0);
        case 'dueTotal':
          return Number(row.dueTotal ?? 0);
        default:
          return '';
      }
    };

    this.exceptionalDataSource.filterPredicate = (row, filter) => {
      const haystack = `${row.eventName} ${row.status} ${this.toFrenchStatus(row.status)} ${row.expectedTotal} ${row.paidTotal} ${row.dueTotal}`.toLowerCase();
      return haystack.includes(filter);
    };
  }

  ngOnInit(): void {
    this.loadDashboard();

    this.selectedMemberId.valueChanges
      .pipe(
        switchMap((memberId) => {
          if (!memberId) {
            return of(null);
          }

          return this.reportsApi.getMemberBalance(memberId);
        })
      )
      .subscribe({
        next: (balance) => {
          this.memberBalance = balance;
        },
        error: () => {
          this.errorMessage = 'Impossible de charger le solde du membre sélectionné.';
        }
      });
  }

  get isExceptionalTableEmpty(): boolean {
    return this.exceptionalDataSource.filteredData.length === 0;
  }

  onExceptionalSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.exceptionalSearchTerm = value;
    this.applyExceptionalFilter();
  }

  toFrenchStatus(status: string): string {
    const map: Record<string, string> = {
      OPEN: 'Ouvert',
      CLOSED: 'Clôturé',
      OUVERT: 'Ouvert',
      CLOTURE: 'Clôturé'
    };

    return map[status] ?? status;
  }

  private loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      globalBalance: this.reportsApi.getGlobalBalance(),
      categoryBalances: this.reportsApi.getCategoryBalances(),
      members: this.membersApi.getMembers(),
      exceptionalEvents: this.eventsApi.getExceptionalEvents()
    })
      .pipe(
        switchMap(({ globalBalance, categoryBalances, members, exceptionalEvents }) => {
          const exceptionalStatusRequests = exceptionalEvents.length
            ? forkJoin(exceptionalEvents.map((event) => this.reportsApi.getExceptionalEventStatus(event.id)))
            : of([] as ExceptionalEventStatusReport[]);

          return exceptionalStatusRequests.pipe(
            switchMap((exceptionalStatuses) =>
              of({
                globalBalance,
                categoryBalances,
                members,
                exceptionalStatuses
              })
            )
          );
        }),
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: ({ globalBalance, categoryBalances, members, exceptionalStatuses }) => {
          this.globalBalance = globalBalance;
          this.categoryBalances = categoryBalances;
          this.members = members;
          this.exceptionalDataSource.data = this.toExceptionalSummaryRows(exceptionalStatuses);
          this.applyExceptionalFilter();

          if (members.length) {
            this.selectedMemberId.setValue(members[0].id);
          }
        },
        error: () => {
          this.errorMessage = 'Impossible de charger les données du tableau de bord admin.';
        }
      });
  }

  private applyExceptionalFilter(): void {
    this.exceptionalDataSource.filter = this.exceptionalSearchTerm.trim().toLowerCase();
    this.exceptionalDataSource.paginator?.firstPage();
  }

  private toExceptionalSummaryRows(reports: ExceptionalEventStatusReport[]): ExceptionalSummaryRow[] {
    return reports
      .map((report) => ({
        eventName: report.eventName,
        status: report.status,
        expectedTotal: report.expectedTotal,
        paidTotal: report.paidTotal,
        dueTotal: report.dueTotal
      }))
      .sort((a, b) => a.eventName.localeCompare(b.eventName));
  }
}
