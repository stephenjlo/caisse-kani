import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { finalize, forkJoin } from 'rxjs';
import { ExceptionalEvent, Member } from '@core/api/models/domain.model';
import { EventsApiService } from '@core/api/services/events-api.service';
import { MembersApiService } from '@core/api/services/members-api.service';
import { FcfaCurrencyPipe } from '@shared/pipes/fcfa-currency.pipe';
import { LoadingSkeletonComponent } from '@shared/ui/loading-skeleton.component';

@Component({
  selector: 'app-admin-cashout-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    FcfaCurrencyPipe,
    LoadingSkeletonComponent
  ],
  template: `
    <section class="page-shell page-shell--wide">
      <h2>Décaissement événement exceptionnel</h2>

      <div *ngIf="loading" class="loading-wrap" aria-label="Chargement des référentiels de décaissement">
        <app-loading-skeleton [lines]="6"></app-loading-skeleton>
      </div>

      <mat-card *ngIf="!loading" class="form-card">
        <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Événement exceptionnel</mat-label>
            <mat-select formControlName="eventId" required>
              <mat-option *ngFor="let event of exceptionalEvents" [value]="event.id">{{ event.name }}</mat-option>
            </mat-select>
            <mat-error *ngIf="hasFieldError('eventId')">{{ fieldError('eventId') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Bénéficiaire</mat-label>
            <mat-select formControlName="beneficiaryMemberId" required>
              <mat-option *ngFor="let member of members" [value]="member.id">{{ member.name }}</mat-option>
            </mat-select>
            <mat-error *ngIf="hasFieldError('beneficiaryMemberId')">{{ fieldError('beneficiaryMemberId') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Total à décaisser</mat-label>
            <input matInput type="number" min="1" formControlName="amount" required>
            <mat-error *ngIf="hasFieldError('amount')">{{ fieldError('amount') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Date opération</mat-label>
            <input matInput type="date" formControlName="dateOperation" required>
            <mat-error *ngIf="hasFieldError('dateOperation')">{{ fieldError('dateOperation') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-row">
            <mat-label>Note</mat-label>
            <textarea matInput rows="2" formControlName="note" maxlength="250"></textarea>
            <mat-hint align="end">{{ form.controls.note.value.length }} / 250</mat-hint>
            <mat-error *ngIf="hasFieldError('note')">{{ fieldError('note') }}</mat-error>
          </mat-form-field>

          <mat-checkbox formControlName="closeEvent" class="full-row checkbox-row">Clôturer l'événement après décaissement</mat-checkbox>

          <h3 class="full-row">Répartition des sources</h3>

          <div formArrayName="breakdowns" class="full-row breakdown-list">
            <div [formGroupName]="index" class="breakdown-row" *ngFor="let item of breakdownControls; let index = index">
              <mat-form-field appearance="outline">
                <mat-label>Source</mat-label>
                <mat-select formControlName="sourceCategory" required>
                  <mat-option value="ORDINARY">ORDINARY</mat-option>
                  <mat-option value="EXCEPTIONAL">EXCEPTIONAL</mat-option>
                </mat-select>
                <mat-error *ngIf="hasBreakdownFieldError(index, 'sourceCategory')">
                  {{ breakdownFieldError('sourceCategory') }}
                </mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Montant source</mat-label>
                <input matInput type="number" min="1" formControlName="amountSource" required>
                <mat-error *ngIf="hasBreakdownFieldError(index, 'amountSource')">
                  {{ breakdownFieldError('amountSource') }}
                </mat-error>
              </mat-form-field>

              <button mat-button color="warn" type="button" (click)="removeBreakdown(index)" [disabled]="breakdownControls.length <= 1">
                Supprimer
              </button>
            </div>
          </div>

          <div class="full-row form-secondary-actions">
            <button mat-stroked-button type="button" (click)="addBreakdown()">Ajouter une source</button>
          </div>

          <p class="full-row sum-row">Somme des sources: <strong>{{ breakdownSum | fcfaCurrency }}</strong></p>
          <p class="error-message full-row" *ngIf="sumError">La somme des sources doit être égale au total.</p>

          <div class="form-actions full-row">
            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || submitting || sumError">
              {{ submitting ? 'Validation en cours...' : 'Valider le décaissement' }}
            </button>
          </div>
        </form>

        <p class="success-message" *ngIf="successMessage">{{ successMessage }}</p>
        <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>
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

      .breakdown-list {
        display: grid;
        gap: 0.6rem;
      }

      .breakdown-row {
        display: grid;
        gap: 0.6rem;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        align-items: center;
      }

      .form-secondary-actions {
        display: flex;
        justify-content: flex-start;
      }

      .sum-row {
        margin-top: 0.2rem;
      }

      .form-actions {
        display: flex;
        justify-content: flex-end;
      }

      .form-actions button {
        min-width: 250px;
      }

      h3 {
        margin-bottom: 0;
      }

      @media (max-width: 900px) {
        .form-grid,
        .breakdown-row {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class AdminCashOutPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    eventId: [0, [Validators.required, Validators.min(1)]],
    beneficiaryMemberId: [0, [Validators.required, Validators.min(1)]],
    amount: [0, [Validators.required, Validators.min(1)]],
    dateOperation: [this.today(), [Validators.required]],
    note: ['', [Validators.maxLength(250)]],
    closeEvent: [false],
    breakdowns: this.fb.array([
      this.createBreakdown('ORDINARY', 0),
      this.createBreakdown('EXCEPTIONAL', 0)
    ])
  });

  loading = false;
  submitting = false;
  successMessage = '';
  errorMessage = '';

  members: Member[] = [];
  exceptionalEvents: ExceptionalEvent[] = [];

  constructor(private readonly eventsApi: EventsApiService, private readonly membersApi: MembersApiService) {}

  ngOnInit(): void {
    this.loading = true;

    forkJoin({
      members: this.membersApi.getMembers(),
      exceptionalEvents: this.eventsApi.getExceptionalEvents()
    })
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: ({ members, exceptionalEvents }) => {
          this.members = members;
          this.exceptionalEvents = exceptionalEvents;

          if (members.length) {
            this.form.patchValue({ beneficiaryMemberId: members[0].id });
          }

          if (exceptionalEvents.length) {
            this.form.patchValue({ eventId: exceptionalEvents[0].id });
          }
        },
        error: () => {
          this.errorMessage = 'Impossible de charger les référentiels de décaissement.';
        }
      });
  }

  get breakdownControls(): FormArray['controls'] {
    return this.breakdowns.controls;
  }

  get breakdowns(): FormArray {
    return this.form.get('breakdowns') as FormArray;
  }

  get breakdownSum(): number {
    return this.breakdowns.controls.reduce((sum, control) => sum + Number(control.get('amountSource')?.value ?? 0), 0);
  }

  get sumError(): boolean {
    const total = Number(this.form.get('amount')?.value ?? 0);
    return Math.abs(this.breakdownSum - total) > 0.001;
  }

  addBreakdown(): void {
    this.breakdowns.push(this.createBreakdown('ORDINARY', 0));
  }

  removeBreakdown(index: number): void {
    if (this.breakdowns.length <= 1) {
      return;
    }

    this.breakdowns.removeAt(index);
  }

  submit(): void {
    if (this.form.invalid || this.submitting || this.sumError) {
      this.form.markAllAsTouched();
      this.breakdowns.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.successMessage = '';
    this.errorMessage = '';

    const raw = this.form.getRawValue();

    this.eventsApi
      .createExceptionalCashOut(raw.eventId, {
        beneficiaryMemberId: raw.beneficiaryMemberId,
        amount: raw.amount,
        dateOperation: raw.dateOperation,
        note: raw.note,
        closeEvent: raw.closeEvent,
        breakdowns: raw.breakdowns.map((item) => ({
          sourceCategory: item.sourceCategory,
          amountSource: Number(item.amountSource)
        }))
      })
      .pipe(
        finalize(() => {
          this.submitting = false;
        })
      )
      .subscribe({
        next: (result) => {
          this.successMessage = `Décaissement créé (mouvement #${result.movementId}, statut événement: ${result.status}).`;
        },
        error: (error) => {
          this.errorMessage = error?.error?.message ?? 'Échec de création du décaissement exceptionnel.';
        }
      });
  }

  hasFieldError(controlName: 'eventId' | 'beneficiaryMemberId' | 'amount' | 'dateOperation' | 'note'): boolean {
    const control = this.form.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  fieldError(controlName: 'eventId' | 'beneficiaryMemberId' | 'amount' | 'dateOperation' | 'note'): string {
    const control = this.form.get(controlName);
    const errors = control?.errors ?? null;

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

  hasBreakdownFieldError(index: number, controlName: 'sourceCategory' | 'amountSource'): boolean {
    const group = this.breakdowns.at(index);
    const control = group.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  breakdownFieldError(controlName: 'sourceCategory' | 'amountSource'): string {
    if (controlName === 'sourceCategory') {
      return 'La source est obligatoire.';
    }

    return 'Le montant source doit être supérieur à 0.';
  }

  private createBreakdown(sourceCategory: 'ORDINARY' | 'EXCEPTIONAL', amountSource: number) {
    return this.fb.nonNullable.group({
      sourceCategory: [sourceCategory, Validators.required],
      amountSource: [amountSource, [Validators.required, Validators.min(1)]]
    });
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
