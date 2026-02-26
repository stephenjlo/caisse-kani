import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'app-summary-card',
  standalone: true,
  imports: [CommonModule, MatCardModule],
  template: `
    <mat-card class="summary-card">
      <p class="title">{{ title }}</p>
      <p class="value">{{ value }}</p>
      <p *ngIf="subtitle" class="subtitle">{{ subtitle }}</p>
    </mat-card>
  `,
  styles: [
    `
      .summary-card {
        min-height: 124px;
      }

      .title {
        margin: 0;
        color: #5f6368;
        font-size: 0.875rem;
      }

      .value {
        margin: 12px 0 0;
        font-size: 1.6rem;
        font-weight: 600;
      }

      .subtitle {
        margin: 8px 0 0;
        color: #5f6368;
        font-size: 0.875rem;
      }
    `
  ]
})
export class SummaryCardComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) value = '';
  @Input() subtitle = '';
}
