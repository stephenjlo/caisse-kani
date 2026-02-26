import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin } from 'rxjs';
import { BalanceSummary, Member } from '../../../core/models/domain.model';
import { MembersApiService } from '../../../core/services/members-api.service';
import { ReportsApiService } from '../../../core/services/reports-api.service';
import { SummaryCardComponent } from '../../../shared/components/summary-card.component';
import { FcfaCurrencyPipe } from '../../../shared/pipes/fcfa-currency.pipe';

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    SummaryCardComponent,
    FcfaCurrencyPipe
  ],
  template: `
    <section class="page-shell">
      <h2>Tableau de bord Trésorier / Admin</h2>

      <div *ngIf="loading" class="loading-wrap">
        <mat-spinner diameter="34"></mat-spinner>
      </div>

      <p class="error-message" *ngIf="errorMessage">{{ errorMessage }}</p>

      <div class="page-grid" *ngIf="!loading">
        <app-summary-card title="Solde global" [value]="globalBalance.balance | fcfaCurrency"></app-summary-card>
        <app-summary-card title="Entrées globales" [value]="globalBalance.entries | fcfaCurrency"></app-summary-card>
        <app-summary-card title="Sorties globales" [value]="globalBalance.exits | fcfaCurrency"></app-summary-card>
      </div>

      <div class="page-grid" *ngIf="!loading">
        <app-summary-card title="Ordinaire" [value]="categoryBalances['ORDINARY']?.balance | fcfaCurrency"></app-summary-card>
        <app-summary-card title="Exceptionnel" [value]="categoryBalances['EXCEPTIONAL']?.balance | fcfaCurrency"></app-summary-card>
        <app-summary-card title="Prêts" [value]="categoryBalances['LOAN']?.balance | fcfaCurrency"></app-summary-card>
      </div>

      <mat-card *ngIf="!loading" class="member-card">
        <h3>Solde par membre</h3>

        <mat-form-field appearance="outline">
          <mat-label>Membre</mat-label>
          <mat-select [formControl]="selectedMemberId">
            <mat-option *ngFor="let member of members" [value]="member.id">{{ member.name }}</mat-option>
          </mat-select>
        </mat-form-field>

        <div class="member-balance" *ngIf="memberBalance">
          <p><strong>Entrées:</strong> {{ memberBalance.entries | fcfaCurrency }}</p>
          <p><strong>Sorties:</strong> {{ memberBalance.exits | fcfaCurrency }}</p>
          <p><strong>Solde:</strong> {{ memberBalance.balance | fcfaCurrency }}</p>
        </div>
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

      .member-card {
        margin-top: 1rem;
      }

      .member-balance {
        display: grid;
        gap: 0.3rem;
      }

      p {
        margin: 0;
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

  constructor(private readonly reportsApi: ReportsApiService, private readonly membersApi: MembersApiService) {}

  ngOnInit(): void {
    this.loadDashboard();

    this.selectedMemberId.valueChanges.subscribe((memberId) => {
      if (!memberId) {
        this.memberBalance = null;
        return;
      }

      this.reportsApi.getMemberBalance(memberId).subscribe({
        next: (balance) => {
          this.memberBalance = balance;
        },
        error: () => {
          this.errorMessage = 'Impossible de charger le solde du membre sélectionné.';
        }
      });
    });
  }

  private loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      globalBalance: this.reportsApi.getGlobalBalance(),
      categoryBalances: this.reportsApi.getCategoryBalances(),
      members: this.membersApi.getMembers()
    }).subscribe({
      next: ({ globalBalance, categoryBalances, members }) => {
        this.loading = false;
        this.globalBalance = globalBalance;
        this.categoryBalances = categoryBalances;
        this.members = members;

        if (members.length) {
          this.selectedMemberId.setValue(members[0].id);
        }
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Impossible de charger les données du tableau de bord admin.';
      }
    });
  }
}
