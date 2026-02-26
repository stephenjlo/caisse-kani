import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin, of, switchMap } from 'rxjs';
import { FcfaCurrencyPipe } from '../../../shared/pipes/fcfa-currency.pipe';
import { SummaryCardComponent } from '../../../shared/components/summary-card.component';
import { EventsApiService } from '../../../core/services/events-api.service';
import { ReportsApiService } from '../../../core/services/reports-api.service';
import {
  ExceptionalEventStatusReport,
  OccurrenceStatusReport
} from '../../../core/models/domain.model';

@Component({
  selector: 'app-member-dashboard-page',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatProgressSpinnerModule, FcfaCurrencyPipe, SummaryCardComponent],
  template: `
    <section class="page-shell">
      <h2>Espace Membre</h2>
      <p>Suivi de vos cotisations ordinaires et événements exceptionnels.</p>

      <div *ngIf="loading" class="loading-wrap">
        <mat-spinner diameter="34"></mat-spinner>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

      <div class="page-grid" *ngIf="!loading">
        <app-summary-card title="Occurrences ordinaires à jour" [value]="occurrenceUpToDate + ' / ' + occurrenceTotal"></app-summary-card>
        <app-summary-card title="Total dû (ordinaire)" [value]="occurrenceDue | fcfaCurrency"></app-summary-card>
        <app-summary-card title="Total reliquat (exceptionnel)" [value]="exceptionalCredit | fcfaCurrency"></app-summary-card>
      </div>

      <div class="content-grid" *ngIf="!loading">
        <mat-card class="table-card">
          <h3>Ordinaire (dimanches)</h3>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Payé</th>
                <th>Attendu</th>
                <th>Dû</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let report of occurrenceReports">
                <td>{{ report.dateOccurrence }}</td>
                <td>{{ currentOccurrencePaid(report) | fcfaCurrency }}</td>
                <td>{{ report.expectedPerMember | fcfaCurrency }}</td>
                <td>{{ currentOccurrenceDue(report) | fcfaCurrency }}</td>
                <td>{{ currentOccurrenceAJour(report) ? 'À jour' : 'En retard' }}</td>
              </tr>
            </tbody>
          </table>
        </mat-card>

        <mat-card class="table-card">
          <h3>Événements exceptionnels</h3>
          <table>
            <thead>
              <tr>
                <th>Événement</th>
                <th>Payé</th>
                <th>Attendu</th>
                <th>Dû</th>
                <th>Reliquat</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let report of exceptionalReports">
                <td>{{ report.eventName }}</td>
                <td>{{ currentExceptionalPaid(report) | fcfaCurrency }}</td>
                <td>{{ report.expectedPerMember | fcfaCurrency }}</td>
                <td>{{ currentExceptionalDue(report) | fcfaCurrency }}</td>
                <td>{{ currentExceptionalCredit(report) | fcfaCurrency }}</td>
              </tr>
            </tbody>
          </table>
        </mat-card>
      </div>
    </section>
  `,
  styles: [
    `
      .loading-wrap {
        display: flex;
        justify-content: center;
        margin-top: 1.5rem;
      }

      .content-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 1rem;
        margin-top: 1rem;
      }

      table {
        width: 100%;
        border-collapse: collapse;
      }

      th,
      td {
        padding: 0.6rem;
        border-bottom: 1px solid #edf0f2;
        text-align: left;
      }

      h3 {
        margin-top: 0;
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

  constructor(private readonly eventsApi: EventsApiService, private readonly reportsApi: ReportsApiService) {}

  ngOnInit(): void {
    this.load();
  }

  currentOccurrencePaid(report: OccurrenceStatusReport): number {
    return Number(report.members[0]?.paidAmount ?? 0);
  }

  currentOccurrenceDue(report: OccurrenceStatusReport): number {
    return Number(report.members[0]?.dueAmount ?? 0);
  }

  currentOccurrenceAJour(report: OccurrenceStatusReport): boolean {
    return Boolean(report.members[0]?.aJour ?? false);
  }

  currentExceptionalPaid(report: ExceptionalEventStatusReport): number {
    return Number(report.members[0]?.paidAmount ?? 0);
  }

  currentExceptionalDue(report: ExceptionalEventStatusReport): number {
    return Number(report.members[0]?.dueAmount ?? 0);
  }

  currentExceptionalCredit(report: ExceptionalEventStatusReport): number {
    return Number(report.members[0]?.creditAmount ?? 0);
  }

  private load(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      occurrences: this.eventsApi.getOccurrences(),
      exceptionalEvents: this.eventsApi.getExceptionalEvents()
    })
      .pipe(
        switchMap(({ occurrences, exceptionalEvents }) => {
          const recentOccurrences = [...occurrences]
            .sort((a, b) => b.dateOccurrence.localeCompare(a.dateOccurrence))
            .slice(0, 8);

          const occurrenceRequests = recentOccurrences.length
            ? forkJoin(recentOccurrences.map((occurrence) => this.reportsApi.getOccurrenceStatus(occurrence.id)))
            : of([] as OccurrenceStatusReport[]);

          const exceptionalRequests = exceptionalEvents.length
            ? forkJoin(exceptionalEvents.map((event) => this.reportsApi.getExceptionalEventStatus(event.id)))
            : of([] as ExceptionalEventStatusReport[]);

          return forkJoin({ occurrenceReports: occurrenceRequests, exceptionalReports: exceptionalRequests });
        })
      )
      .subscribe({
        next: ({ occurrenceReports, exceptionalReports }) => {
          this.loading = false;
          this.occurrenceReports = occurrenceReports;
          this.exceptionalReports = exceptionalReports;

          this.occurrenceTotal = occurrenceReports.length;
          this.occurrenceUpToDate = occurrenceReports.filter((report) => this.currentOccurrenceAJour(report)).length;
          this.occurrenceDue = occurrenceReports.reduce((sum, report) => sum + this.currentOccurrenceDue(report), 0);
          this.exceptionalCredit = exceptionalReports.reduce((sum, report) => sum + this.currentExceptionalCredit(report), 0);
        },
        error: () => {
          this.loading = false;
          this.errorMessage = 'Impossible de charger le tableau de bord membre.';
        }
      });
  }
}
