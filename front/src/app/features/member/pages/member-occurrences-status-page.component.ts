import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { forkJoin, of, switchMap } from 'rxjs';
import { EventsApiService } from '../../../core/services/events-api.service';
import { ReportsApiService } from '../../../core/services/reports-api.service';
import { OccurrenceStatusReport } from '../../../core/models/domain.model';
import { FcfaCurrencyPipe } from '../../../shared/pipes/fcfa-currency.pipe';

interface OccurrenceRow {
  date: string;
  paid: string;
  expected: string;
  due: string;
  aJour: boolean;
}

@Component({
  selector: 'app-member-occurrences-status-page',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatProgressSpinnerModule, MatTableModule, FcfaCurrencyPipe],
  template: `
    <section class="page-shell">
      <h2>Statut des occurrences ordinaires</h2>

      <div *ngIf="loading" class="loading-wrap">
        <mat-spinner diameter="34"></mat-spinner>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

      <mat-card *ngIf="!loading" class="table-card">
        <table mat-table [dataSource]="rows">
          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>Date</th>
            <td mat-cell *matCellDef="let row">{{ row.date }}</td>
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

          <ng-container matColumnDef="aJour">
            <th mat-header-cell *matHeaderCellDef>À jour</th>
            <td mat-cell *matCellDef="let row">{{ row.aJour ? 'Oui' : 'Non' }}</td>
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
export class MemberOccurrencesStatusPageComponent implements OnInit {
  displayedColumns = ['date', 'paid', 'expected', 'due', 'aJour'];
  rows: OccurrenceRow[] = [];
  loading = false;
  errorMessage = '';

  constructor(private readonly eventsApi: EventsApiService, private readonly reportsApi: ReportsApiService) {}

  ngOnInit(): void {
    this.loading = true;

    this.eventsApi
      .getOccurrences()
      .pipe(
        switchMap((occurrences) => {
          if (!occurrences.length) {
            return of([] as OccurrenceStatusReport[]);
          }

          return forkJoin(occurrences.map((occurrence) => this.reportsApi.getOccurrenceStatus(occurrence.id)));
        })
      )
      .subscribe({
        next: (reports) => {
          this.loading = false;
          this.rows = reports
            .map((report) => {
              const memberStatus = report.members[0];

              return {
                date: report.dateOccurrence,
                paid: memberStatus?.paidAmount ?? '0',
                expected: report.expectedPerMember,
                due: memberStatus?.dueAmount ?? report.expectedPerMember,
                aJour: Boolean(memberStatus?.aJour ?? false)
              };
            })
            .sort((a, b) => b.date.localeCompare(a.date));
        },
        error: () => {
          this.loading = false;
          this.errorMessage = 'Impossible de charger le statut des occurrences.';
        }
      });
  }
}
