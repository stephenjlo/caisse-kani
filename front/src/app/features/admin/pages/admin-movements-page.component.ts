import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { forkJoin } from 'rxjs';
import { EventOccurrence, ExceptionalEvent, Member, Movement, PaymentAllocation } from '../../../core/models/domain.model';
import { EventsApiService } from '../../../core/services/events-api.service';
import { MembersApiService } from '../../../core/services/members-api.service';
import { MovementsApiService } from '../../../core/services/movements-api.service';
import { ReportsApiService } from '../../../core/services/reports-api.service';
import { FcfaCurrencyPipe } from '../../../shared/pipes/fcfa-currency.pipe';

@Component({
  selector: 'app-admin-movements-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
    MatTabsModule,
    FcfaCurrencyPipe
  ],
  template: `
    <section class="page-shell">
      <h2>Saisie des mouvements</h2>

      <div *ngIf="loading" class="loading-wrap">
        <mat-spinner diameter="34"></mat-spinner>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>
      <p class="success-message" *ngIf="successMessage">{{ successMessage }}</p>

      <mat-tab-group *ngIf="!loading">
        <mat-tab label="Paiement ordinaire">
          <mat-card>
            <form [formGroup]="ordinaryForm" (ngSubmit)="submitOrdinary()" class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Membre</mat-label>
                <mat-select formControlName="memberId">
                  <mat-option *ngFor="let member of members" [value]="member.id">{{ member.name }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Occurrence (dimanche)</mat-label>
                <mat-select formControlName="occurrenceId">
                  <mat-option *ngFor="let occurrence of ordinaryOccurrences" [value]="occurrence.id">
                    {{ occurrence.dateOccurrence }}
                  </mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Montant</mat-label>
                <input matInput type="number" min="1" formControlName="amount">
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Date opération</mat-label>
                <input matInput type="date" formControlName="dateOperation">
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-row">
                <mat-label>Note</mat-label>
                <input matInput formControlName="note">
              </mat-form-field>

              <mat-checkbox formControlName="fifoCatchup">Rattrapage FIFO activé</mat-checkbox>

              <button mat-flat-button color="primary" type="submit" [disabled]="ordinaryForm.invalid || savingOrdinary">
                Enregistrer le paiement ordinaire
              </button>
            </form>

            <div *ngIf="ordinaryResult" class="result-box">
              <h3>Résultat d'allocation</h3>
              <p>Montant enregistré: {{ ordinaryResult.amount | fcfaCurrency }}</p>

              <table mat-table [dataSource]="ordinaryResult.paymentAllocations ?? []" *ngIf="(ordinaryResult.paymentAllocations ?? []).length">
                <ng-container matColumnDef="occurrence">
                  <th mat-header-cell *matHeaderCellDef>Occurrence couverte</th>
                  <td mat-cell *matCellDef="let allocation">{{ allocationOccurrenceDate(allocation) }}</td>
                </ng-container>

                <ng-container matColumnDef="amount">
                  <th mat-header-cell *matHeaderCellDef>Montant alloué</th>
                  <td mat-cell *matCellDef="let allocation">{{ allocation.amountAllocated | fcfaCurrency }}</td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="ordinaryColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: ordinaryColumns"></tr>
              </table>
            </div>
          </mat-card>
        </mat-tab>

        <mat-tab label="Paiement exceptionnel">
          <mat-card>
            <form [formGroup]="exceptionalForm" (ngSubmit)="submitExceptional()" class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Événement</mat-label>
                <mat-select formControlName="eventId">
                  <mat-option *ngFor="let event of exceptionalEvents" [value]="event.id">{{ event.name }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Membre</mat-label>
                <mat-select formControlName="memberId">
                  <mat-option *ngFor="let member of members" [value]="member.id">{{ member.name }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Montant</mat-label>
                <input matInput type="number" min="1" formControlName="amount">
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Date opération</mat-label>
                <input matInput type="date" formControlName="dateOperation">
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-row">
                <mat-label>Note</mat-label>
                <input matInput formControlName="note">
              </mat-form-field>

              <button mat-flat-button color="primary" type="submit" [disabled]="exceptionalForm.invalid || savingExceptional">
                Enregistrer le paiement exceptionnel
              </button>
            </form>

            <div *ngIf="exceptionalMemberStatus" class="result-box">
              <h3>Reliquat après enregistrement</h3>
              <p>Payé: {{ exceptionalMemberStatus.paidAmount | fcfaCurrency }}</p>
              <p>Dû: {{ exceptionalMemberStatus.dueAmount | fcfaCurrency }}</p>
              <p>Reliquat: {{ exceptionalMemberStatus.creditAmount | fcfaCurrency }}</p>
            </div>
          </mat-card>
        </mat-tab>
      </mat-tab-group>
    </section>
  `,
  styles: [
    `
      .loading-wrap {
        display: flex;
        justify-content: center;
        margin-top: 1rem;
      }

      .form-grid {
        display: grid;
        gap: 0.8rem;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      }

      .full-row {
        grid-column: 1 / -1;
      }

      .result-box {
        margin-top: 1rem;
        padding: 0.8rem;
        background: #f4f8ff;
        border-radius: 8px;
      }

      p {
        margin: 0.3rem 0;
      }
    `
  ]
})
export class AdminMovementsPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  readonly ordinaryForm = this.fb.nonNullable.group({
    memberId: [0, [Validators.required, Validators.min(1)]],
    occurrenceId: [0, [Validators.required, Validators.min(1)]],
    amount: [0, [Validators.required, Validators.min(1)]],
    dateOperation: [this.today(), [Validators.required]],
    note: [''],
    fifoCatchup: [true]
  });

  readonly exceptionalForm = this.fb.nonNullable.group({
    eventId: [0, [Validators.required, Validators.min(1)]],
    memberId: [0, [Validators.required, Validators.min(1)]],
    amount: [0, [Validators.required, Validators.min(1)]],
    dateOperation: [this.today(), [Validators.required]],
    note: ['']
  });

  ordinaryColumns = ['occurrence', 'amount'];

  loading = false;
  savingOrdinary = false;
  savingExceptional = false;
  errorMessage = '';
  successMessage = '';

  members: Member[] = [];
  ordinaryOccurrences: EventOccurrence[] = [];
  exceptionalEvents: ExceptionalEvent[] = [];

  ordinaryResult: Movement | null = null;
  exceptionalMemberStatus: { paidAmount: string; dueAmount: string; creditAmount: string } | null = null;

  constructor(
    private readonly membersApi: MembersApiService,
    private readonly eventsApi: EventsApiService,
    private readonly movementsApi: MovementsApiService,
    private readonly reportsApi: ReportsApiService
  ) {}

  ngOnInit(): void {
    this.loadReferences();
  }

  submitOrdinary(): void {
    if (this.ordinaryForm.invalid || this.savingOrdinary) {
      return;
    }

    this.savingOrdinary = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.ordinaryResult = null;

    const raw = this.ordinaryForm.getRawValue();

    this.movementsApi
      .recordOrdinaryPayment({
        memberId: raw.memberId,
        occurrenceId: raw.occurrenceId,
        amount: raw.amount,
        dateOperation: raw.dateOperation,
        note: raw.note,
        fifoCatchup: raw.fifoCatchup
      })
      .subscribe({
        next: (movement) => {
          this.savingOrdinary = false;
          this.ordinaryResult = movement;
          this.successMessage = 'Paiement ordinaire enregistré.';
        },
        error: () => {
          this.savingOrdinary = false;
          this.errorMessage = 'Échec lors de l\'enregistrement du paiement ordinaire.';
        }
      });
  }

  submitExceptional(): void {
    if (this.exceptionalForm.invalid || this.savingExceptional) {
      return;
    }

    this.savingExceptional = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.exceptionalMemberStatus = null;

    const raw = this.exceptionalForm.getRawValue();

    this.movementsApi
      .recordExceptionalPayment({
        exceptionalEventId: raw.eventId,
        memberId: raw.memberId,
        amount: raw.amount,
        dateOperation: raw.dateOperation,
        note: raw.note
      })
      .subscribe({
        next: () => {
          this.reportsApi.getExceptionalEventStatus(raw.eventId).subscribe({
            next: (report) => {
              this.savingExceptional = false;
              this.successMessage = 'Paiement exceptionnel enregistré.';
              this.exceptionalMemberStatus = report.members.find((member) => member.memberId === raw.memberId) ?? null;
            },
            error: () => {
              this.savingExceptional = false;
              this.errorMessage = 'Paiement enregistré, mais statut reliquat indisponible.';
            }
          });
        },
        error: () => {
          this.savingExceptional = false;
          this.errorMessage = 'Échec lors de l\'enregistrement du paiement exceptionnel.';
        }
      });
  }

  allocationOccurrenceDate(allocation: PaymentAllocation): string {
    const occurrence = allocation.eventOccurrence as { dateOccurrence?: string } | undefined;
    return occurrence?.dateOccurrence ?? 'Occurrence';
  }

  private loadReferences(): void {
    this.loading = true;

    forkJoin({
      members: this.membersApi.getMembers(),
      occurrences: this.eventsApi.getOccurrences(),
      exceptionalEvents: this.eventsApi.getExceptionalEvents()
    }).subscribe({
      next: ({ members, occurrences, exceptionalEvents }) => {
        this.loading = false;
        this.members = members;
        this.ordinaryOccurrences = occurrences
          .filter((occurrence) => {
            const categoryCode = occurrence.series?.category?.code;
            return !categoryCode || categoryCode === 'ORDINARY';
          })
          .sort((a, b) => b.dateOccurrence.localeCompare(a.dateOccurrence));
        this.exceptionalEvents = exceptionalEvents;

        if (members.length) {
          this.ordinaryForm.patchValue({ memberId: members[0].id });
          this.exceptionalForm.patchValue({ memberId: members[0].id });
        }

        if (this.ordinaryOccurrences.length) {
          this.ordinaryForm.patchValue({ occurrenceId: this.ordinaryOccurrences[0].id });
        }

        if (this.exceptionalEvents.length) {
          this.exceptionalForm.patchValue({ eventId: this.exceptionalEvents[0].id });
        }
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Impossible de charger les données de référence.';
      }
    });
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
