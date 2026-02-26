import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { forkJoin, of, switchMap } from 'rxjs';
import { EventsApiService } from '../../../core/services/events-api.service';
import { ReportsApiService } from '../../../core/services/reports-api.service';
import { ExceptionalEventStatusReport } from '../../../core/models/domain.model';
import { FcfaCurrencyPipe } from '../../../shared/pipes/fcfa-currency.pipe';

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
  imports: [CommonModule, MatCardModule, MatProgressSpinnerModule, MatTableModule, FcfaCurrencyPipe],
  template: `
    <section class="page-shell">
      <h2>Statut des événements exceptionnels</h2>

      <div *ngIf="loading" class="loading-wrap">
        <mat-spinner diameter="34"></mat-spinner>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

      <mat-card *ngIf="!loading" class="table-card">
        <table mat-table [dataSource]="rows">
          <ng-container matColumnDef="eventName">
            <th mat-header-cell *matHeaderCellDef>Événement</th>
            <td mat-cell *matCellDef="let row">{{ row.eventName }}</td>
          </ng-container>

          <ng-container matColumnDef="paid">
            <th mat-header-cell *matHeaderCellDef>Payé</th>
            <td mat-cell *matCellDef="let row">{{ row.paid | fcfaCurrency }}</td>
          </ng-container>

          <ng-container matColumnDef="expected">
            <th mat-header-cell *matHeaderCellDef>Attendu</th>
            <td mat-cell *matCellDef="let row">{{ row.expected | fcfaCurrency }}</td>
          </ng-container>

          <ng-container matColumnDef="due">
            <th mat-header-cell *matHeaderCellDef>Dû</th>
            <td mat-cell *matCellDef="let row">{{ row.due | fcfaCurrency }}</td>
          </ng-container>

          <ng-container matColumnDef="credit">
            <th mat-header-cell *matHeaderCellDef>Reliquat</th>
            <td mat-cell *matCellDef="let row">{{ row.credit | fcfaCurrency }}</td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        </table>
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
    `
  ]
})
export class MemberExceptionalStatusPageComponent implements OnInit {
  displayedColumns = ['eventName', 'paid', 'expected', 'due', 'credit'];
  rows: ExceptionalRow[] = [];
  loading = false;
  errorMessage = '';

  constructor(private readonly eventsApi: EventsApiService, private readonly reportsApi: ReportsApiService) {}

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
        })
      )
      .subscribe({
        next: (reports) => {
          this.loading = false;
          this.rows = reports
            .map((report) => {
              const memberStatus = report.members[0];

              return {
                eventName: report.eventName,
                paid: memberStatus?.paidAmount ?? '0',
                expected: report.expectedPerMember,
                due: memberStatus?.dueAmount ?? report.expectedPerMember,
                credit: memberStatus?.creditAmount ?? '0'
              };
            })
            .sort((a, b) => a.eventName.localeCompare(b.eventName));
        },
        error: () => {
          this.loading = false;
          this.errorMessage = 'Impossible de charger le statut exceptionnel.';
        }
      });
  }
}
