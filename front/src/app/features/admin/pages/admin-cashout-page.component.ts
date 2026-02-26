import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin } from 'rxjs';
import { ExceptionalEvent, Member } from '../../../core/models/domain.model';
import { EventsApiService } from '../../../core/services/events-api.service';
import { MembersApiService } from '../../../core/services/members-api.service';
import { FcfaCurrencyPipe } from '../../../shared/pipes/fcfa-currency.pipe';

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
    MatProgressSpinnerModule,
    MatSelectModule,
    FcfaCurrencyPipe
  ],
  template: `
    <section class="page-shell">
      <h2>Décaissement événement exceptionnel</h2>

      <div *ngIf="loading" class="loading-wrap">
        <mat-spinner diameter="34"></mat-spinner>
      </div>

      <mat-card *ngIf="!loading">
        <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Événement exceptionnel</mat-label>
            <mat-select formControlName="eventId">
              <mat-option *ngFor="let event of exceptionalEvents" [value]="event.id">{{ event.name }}</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Bénéficiaire</mat-label>
            <mat-select formControlName="beneficiaryMemberId">
              <mat-option *ngFor="let member of members" [value]="member.id">{{ member.name }}</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Total à décaisser</mat-label>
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

          <mat-checkbox formControlName="closeEvent">Clôturer l'événement après décaissement</mat-checkbox>

          <h3 class="full-row">Répartition des sources</h3>

          <div formArrayName="breakdowns" class="full-row breakdown-list">
            <div [formGroupName]="index" class="breakdown-row" *ngFor="let item of breakdownControls; let index = index">
              <mat-form-field appearance="outline">
                <mat-label>Source</mat-label>
                <mat-select formControlName="sourceCategory">
                  <mat-option value="ORDINARY">ORDINARY</mat-option>
                  <mat-option value="EXCEPTIONAL">EXCEPTIONAL</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Montant source</mat-label>
                <input matInput type="number" min="1" formControlName="amountSource">
              </mat-form-field>

              <button mat-button color="warn" type="button" (click)="removeBreakdown(index)" [disabled]="breakdownControls.length <= 1">
                Supprimer
              </button>
            </div>
          </div>

          <button mat-button type="button" (click)="addBreakdown()">Ajouter une source</button>

          <p class="full-row">Somme des sources: <strong>{{ breakdownSum | fcfaCurrency }}</strong></p>
          <p class="error-message full-row" *ngIf="sumError">La somme des sources doit être égale au total.</p>

          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || submitting || sumError">
            Valider le décaissement
          </button>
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
        gap: 0.8rem;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      }

      .full-row {
        grid-column: 1 / -1;
      }

      .breakdown-list {
        display: grid;
        gap: 0.6rem;
      }

      .breakdown-row {
        display: grid;
        gap: 0.6rem;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        align-items: center;
      }

      h3 {
        margin-bottom: 0;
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
    note: [''],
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
    }).subscribe({
      next: ({ members, exceptionalEvents }) => {
        this.loading = false;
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
        this.loading = false;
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
      .subscribe({
        next: (result) => {
          this.submitting = false;
          this.successMessage = `Décaissement créé (mouvement #${result.movementId}, statut événement: ${result.status}).`;
        },
        error: (error) => {
          this.submitting = false;
          this.errorMessage = error?.error?.message ?? 'Échec de création du décaissement exceptionnel.';
        }
      });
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
