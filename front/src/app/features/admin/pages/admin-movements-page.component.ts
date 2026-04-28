import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { catchError, finalize, forkJoin, map, of, switchMap } from 'rxjs';
import { EventOccurrence, ExceptionalEvent, Member, Movement, PaymentAllocation } from '@core/api/models/domain.model';
import { EventsApiService } from '@core/api/services/events-api.service';
import { MembersApiService } from '@core/api/services/members-api.service';
import { MovementsApiService } from '@core/api/services/movements-api.service';
import { ReportsApiService } from '@core/api/services/reports-api.service';
import { DateFrPipe } from '@shared/pipes/date-fr.pipe';
import { FcfaCurrencyPipe } from '@shared/pipes/fcfa-currency.pipe';
import { EmptyStateComponent } from '@shared/ui/empty-state.component';
import { LoadingSkeletonComponent } from '@shared/ui/loading-skeleton.component';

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
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatTabsModule,
    FcfaCurrencyPipe,
    DateFrPipe,
    EmptyStateComponent,
    LoadingSkeletonComponent
  ],
  template: `
    <section class="page-shell page-shell--wide movements-page">
      <h2>Saisie des mouvements</h2>

      <div *ngIf="loading" class="loading-wrap" aria-label="Chargement des données de référence">
        <app-loading-skeleton [lines]="6"></app-loading-skeleton>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>
      <p class="success-message" *ngIf="successMessage">{{ successMessage }}</p>

      <mat-tab-group *ngIf="!loading" class="movement-tabs" mat-align-tabs="start" [dynamicHeight]="true">
        <mat-tab>
          <ng-template mat-tab-label>
            <span class="tab-label">
              <mat-icon class="tab-icon">event_repeat</mat-icon>
              <span>Paiement ordinaire</span>
            </span>
          </ng-template>

          <mat-card class="form-card movement-form-card">
            <form [formGroup]="ordinaryForm" (ngSubmit)="submitOrdinary()" class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Membre</mat-label>
                <mat-select formControlName="memberId" required>
                  <mat-option *ngFor="let member of members" [value]="member.id">{{ member.name }}</mat-option>
                </mat-select>
                <mat-error *ngIf="hasOrdinaryFieldError('memberId')">{{ ordinaryFieldError('memberId') }}</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Occurrence (dimanche)</mat-label>
                <mat-select formControlName="occurrenceId" required>
                  <mat-option *ngFor="let occurrence of ordinaryOccurrences" [value]="occurrence.id">
                    {{ occurrence.dateOccurrence | dateFr }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="hasOrdinaryFieldError('occurrenceId')">{{ ordinaryFieldError('occurrenceId') }}</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Montant</mat-label>
                <input matInput type="number" min="1" formControlName="amount" required>
                <mat-error *ngIf="hasOrdinaryFieldError('amount')">{{ ordinaryFieldError('amount') }}</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Date opération</mat-label>
                <input matInput type="date" formControlName="dateOperation" required>
                <mat-error *ngIf="hasOrdinaryFieldError('dateOperation')">{{ ordinaryFieldError('dateOperation') }}</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-row">
                <mat-label>Note</mat-label>
                <textarea matInput rows="2" formControlName="note" maxlength="250"></textarea>
                <mat-hint align="end">{{ ordinaryForm.controls.note.value.length }} / 250</mat-hint>
                <mat-error *ngIf="hasOrdinaryFieldError('note')">{{ ordinaryFieldError('note') }}</mat-error>
              </mat-form-field>

              <mat-checkbox formControlName="fifoCatchup" class="full-row checkbox-row">Rattrapage FIFO activé</mat-checkbox>

              <div class="form-actions full-row">
                <button mat-flat-button color="primary" type="submit" [disabled]="ordinaryForm.invalid || savingOrdinary">
                  {{ savingOrdinary ? 'Enregistrement...' : 'Enregistrer le paiement ordinaire' }}
                </button>
              </div>
            </form>

            <div *ngIf="ordinaryResult" class="result-box">
              <h3>Résultat d'allocation</h3>
              <p>Montant enregistré: {{ ordinaryResult.amount | fcfaCurrency }}</p>

              <mat-form-field appearance="outline" class="search-field" *ngIf="allocationDataSource.data.length > 0">
                <mat-label>Filtrer les allocations</mat-label>
                <input matInput [value]="allocationSearchTerm" (input)="onAllocationSearchInput($event)" placeholder="Date ou montant...">
              </mat-form-field>

              <app-empty-state
                *ngIf="isAllocationTableEmpty"
                title="Aucune allocation trouvée"
                description="Vérifiez les critères ou la répartition FIFO."
              ></app-empty-state>

              <div class="table-scroll" *ngIf="!isAllocationTableEmpty">
                <table mat-table [dataSource]="allocationDataSource" matSort #allocationSort="matSort">
                  <ng-container matColumnDef="occurrence">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>Occurrence couverte</th>
                    <td mat-cell *matCellDef="let allocation">{{ allocationOccurrenceDate(allocation) | dateFr }}</td>
                  </ng-container>

                  <ng-container matColumnDef="amount">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>Montant alloué</th>
                    <td mat-cell *matCellDef="let allocation">{{ allocation.amountAllocated | fcfaCurrency }}</td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="ordinaryColumns"></tr>
                  <tr mat-row *matRowDef="let row; columns: ordinaryColumns"></tr>
                </table>
              </div>

              <mat-paginator
                *ngIf="!isAllocationTableEmpty"
                #allocationPaginator
                [pageSize]="5"
                [pageSizeOptions]="[5, 10]"
                showFirstLastButtons
              ></mat-paginator>
            </div>
          </mat-card>
        </mat-tab>

        <mat-tab>
          <ng-template mat-tab-label>
            <span class="tab-label">
              <mat-icon class="tab-icon">celebration</mat-icon>
              <span>Paiement exceptionnel</span>
            </span>
          </ng-template>

          <mat-card class="form-card movement-form-card">
            <form [formGroup]="exceptionalForm" (ngSubmit)="submitExceptional()" class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Événement</mat-label>
                <mat-select formControlName="eventId" required>
                  <mat-option *ngFor="let event of exceptionalEvents" [value]="event.id">{{ event.name }}</mat-option>
                </mat-select>
                <mat-error *ngIf="hasExceptionalFieldError('eventId')">{{ exceptionalFieldError('eventId') }}</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Membre</mat-label>
                <mat-select formControlName="memberId" required>
                  <mat-option *ngFor="let member of members" [value]="member.id">{{ member.name }}</mat-option>
                </mat-select>
                <mat-error *ngIf="hasExceptionalFieldError('memberId')">{{ exceptionalFieldError('memberId') }}</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Montant</mat-label>
                <input matInput type="number" min="1" formControlName="amount" required>
                <mat-error *ngIf="hasExceptionalFieldError('amount')">{{ exceptionalFieldError('amount') }}</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Date opération</mat-label>
                <input matInput type="date" formControlName="dateOperation" required>
                <mat-error *ngIf="hasExceptionalFieldError('dateOperation')">{{ exceptionalFieldError('dateOperation') }}</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-row">
                <mat-label>Note</mat-label>
                <textarea matInput rows="2" formControlName="note" maxlength="250"></textarea>
                <mat-hint align="end">{{ exceptionalForm.controls.note.value.length }} / 250</mat-hint>
                <mat-error *ngIf="hasExceptionalFieldError('note')">{{ exceptionalFieldError('note') }}</mat-error>
              </mat-form-field>

              <div class="form-actions full-row">
                <button mat-flat-button color="primary" type="submit" [disabled]="exceptionalForm.invalid || savingExceptional">
                  {{ savingExceptional ? 'Enregistrement...' : 'Enregistrer le paiement exceptionnel' }}
                </button>
              </div>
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
      .movements-page {
        display: grid;
        gap: 1rem;
      }

      .loading-wrap {
        display: flex;
        justify-content: center;
        margin-top: 1rem;
      }

      .movement-form-card {
        width: 100%;
      }

      .tab-label {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        font-weight: 600;
      }

      .tab-icon {
        width: 18px;
        height: 18px;
        font-size: 18px;
      }

      .form-grid {
        display: grid;
        gap: 0.9rem;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      }

      .full-row {
        grid-column: 1 / -1;
      }

      .checkbox-row {
        margin-top: -0.1rem;
      }

      .form-actions {
        display: flex;
        justify-content: flex-end;
      }

      .form-actions button {
        min-width: 260px;
      }

      .result-box {
        margin-top: 1.2rem;
        padding: 0.9rem;
        background: #f4f8ff;
        border-radius: 8px;
      }

      .search-field {
        width: min(360px, 100%);
      }

      .table-scroll {
        overflow-x: auto;
      }

      p {
        margin: 0.3rem 0;
      }

      :host ::ng-deep .movement-tabs .mat-mdc-tab-header {
        margin-bottom: 0.95rem;
      }

      :host ::ng-deep .movement-tabs .mat-mdc-tab-label-container {
        border: 1px solid var(--color-border);
        border-radius: 14px;
        padding: 0.32rem;
        background: rgba(255, 255, 255, 0.92);
      }

      :host ::ng-deep .movement-tabs .mdc-tab-indicator {
        display: none;
      }

      :host ::ng-deep .movement-tabs .mdc-tab {
        min-width: 0;
        height: 42px;
        border-radius: 10px;
        padding-inline: 0.75rem;
      }

      :host ::ng-deep .movement-tabs .mdc-tab--active {
        background: rgba(22, 89, 216, 0.12);
      }

      :host ::ng-deep .movement-tabs .mat-mdc-tab-body-content {
        overflow: visible;
      }

      @media (max-width: 900px) {
        .form-grid {
          grid-template-columns: 1fr;
        }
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
    note: ['', [Validators.maxLength(250)]],
    fifoCatchup: [true]
  });

  readonly exceptionalForm = this.fb.nonNullable.group({
    eventId: [0, [Validators.required, Validators.min(1)]],
    memberId: [0, [Validators.required, Validators.min(1)]],
    amount: [0, [Validators.required, Validators.min(1)]],
    dateOperation: [this.today(), [Validators.required]],
    note: ['', [Validators.maxLength(250)]]
  });

  readonly ordinaryColumns = ['occurrence', 'amount'];
  readonly allocationDataSource = new MatTableDataSource<PaymentAllocation>([]);

  loading = false;
  savingOrdinary = false;
  savingExceptional = false;
  errorMessage = '';
  successMessage = '';
  allocationSearchTerm = '';

  members: Member[] = [];
  ordinaryOccurrences: EventOccurrence[] = [];
  exceptionalEvents: ExceptionalEvent[] = [];

  ordinaryResult: Movement | null = null;
  exceptionalMemberStatus: { paidAmount: string; dueAmount: string; creditAmount: string } | null = null;

  @ViewChild('allocationSort') set allocationSort(sort: MatSort) {
    this.allocationDataSource.sort = sort;
  }

  @ViewChild('allocationPaginator') set allocationPaginator(paginator: MatPaginator) {
    this.allocationDataSource.paginator = paginator;
  }

  constructor(
    private readonly membersApi: MembersApiService,
    private readonly eventsApi: EventsApiService,
    private readonly movementsApi: MovementsApiService,
    private readonly reportsApi: ReportsApiService
  ) {
    this.allocationDataSource.sortingDataAccessor = (allocation, column) => {
      switch (column) {
        case 'occurrence':
          return this.allocationOccurrenceDate(allocation);
        case 'amount':
          return Number(allocation.amountAllocated ?? 0);
        default:
          return '';
      }
    };

    this.allocationDataSource.filterPredicate = (allocation, filter) => {
      const haystack = `${this.allocationOccurrenceDate(allocation)} ${allocation.amountAllocated}`.toLowerCase();
      return haystack.includes(filter);
    };
  }

  ngOnInit(): void {
    this.loadReferences();
  }

  get isAllocationTableEmpty(): boolean {
    return this.allocationDataSource.filteredData.length === 0;
  }

  onAllocationSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.allocationSearchTerm = value;
    this.applyAllocationFilter();
  }

  submitOrdinary(): void {
    if (this.ordinaryForm.invalid || this.savingOrdinary) {
      this.ordinaryForm.markAllAsTouched();
      return;
    }

    this.savingOrdinary = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.ordinaryResult = null;
    this.allocationDataSource.data = [];
    this.allocationSearchTerm = '';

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
      .pipe(
        finalize(() => {
          this.savingOrdinary = false;
        })
      )
      .subscribe({
        next: (movement) => {
          this.ordinaryResult = movement;
          this.allocationDataSource.data = movement.paymentAllocations ?? [];
          this.applyAllocationFilter();
          this.successMessage = 'Paiement ordinaire enregistré.';
        },
        error: () => {
          this.errorMessage = 'Échec lors de l\'enregistrement du paiement ordinaire.';
        }
      });
  }

  submitExceptional(): void {
    if (this.exceptionalForm.invalid || this.savingExceptional) {
      this.exceptionalForm.markAllAsTouched();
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
      .pipe(
        switchMap(() =>
          this.reportsApi.getExceptionalEventStatus(raw.eventId).pipe(
            map((report) => ({ report, reportLoaded: true })),
            catchError(() => of({ report: null, reportLoaded: false }))
          )
        ),
        finalize(() => {
          this.savingExceptional = false;
        })
      )
      .subscribe({
        next: ({ report, reportLoaded }) => {
          this.successMessage = 'Paiement exceptionnel enregistré.';
          this.exceptionalMemberStatus = Array.isArray(report?.members)
            ? report.members.find((member) => member.memberId === raw.memberId) ?? null
            : null;

          if (!reportLoaded) {
            this.errorMessage = 'Paiement enregistré, mais statut reliquat indisponible.';
          }
        },
        error: () => {
          this.errorMessage = 'Échec lors de l\'enregistrement du paiement exceptionnel.';
        }
      });
  }

  allocationOccurrenceDate(allocation: PaymentAllocation): string {
    const occurrence = allocation.eventOccurrence as { dateOccurrence?: string } | undefined;
    return occurrence?.dateOccurrence ?? 'Occurrence';
  }

  hasOrdinaryFieldError(controlName: 'memberId' | 'occurrenceId' | 'amount' | 'dateOperation' | 'note'): boolean {
    const control = this.ordinaryForm.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  ordinaryFieldError(controlName: 'memberId' | 'occurrenceId' | 'amount' | 'dateOperation' | 'note'): string {
    const control = this.ordinaryForm.get(controlName);
    return this.resolveFieldError(controlName, control?.errors ?? null);
  }

  hasExceptionalFieldError(controlName: 'eventId' | 'memberId' | 'amount' | 'dateOperation' | 'note'): boolean {
    const control = this.exceptionalForm.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  exceptionalFieldError(controlName: 'eventId' | 'memberId' | 'amount' | 'dateOperation' | 'note'): string {
    const control = this.exceptionalForm.get(controlName);
    return this.resolveFieldError(controlName, control?.errors ?? null);
  }

  private loadReferences(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      members: this.membersApi.getMembers(),
      occurrences: this.eventsApi.getOccurrences(),
      exceptionalEvents: this.eventsApi.getExceptionalEvents()
    })
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: ({ members, occurrences, exceptionalEvents }) => {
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
          this.errorMessage = 'Impossible de charger les données de référence.';
        }
      });
  }

  private applyAllocationFilter(): void {
    this.allocationDataSource.filter = this.allocationSearchTerm.trim().toLowerCase();
    this.allocationDataSource.paginator?.firstPage();
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private resolveFieldError(
    controlName: 'memberId' | 'occurrenceId' | 'eventId' | 'amount' | 'dateOperation' | 'note',
    errors: Record<string, unknown> | null
  ): string {
    if (!errors) {
      return '';
    }

    if (errors['required']) {
      return 'Ce champ est obligatoire.';
    }

    if (errors['min']) {
      return controlName === 'amount' ? 'Le montant doit être supérieur à 0.' : 'Sélection invalide.';
    }

    if (errors['maxlength']) {
      return 'La note ne doit pas dépasser 250 caractères.';
    }

    return 'Valeur invalide.';
  }
}
