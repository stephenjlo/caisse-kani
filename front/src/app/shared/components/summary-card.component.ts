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
        min-height: 122px;
        border-left: 4px solid rgba(30, 64, 175, 0.45);
        position: relative;
      }

      .summary-card::after {
        content: '';
        position: absolute;
        top: 12px;
        right: 14px;
        width: 10px;
        height: 10px;
        border-radius: 999px;
        background: rgba(245, 158, 11, 0.84);
      }

      .title {
        margin: 0;
        color: #334155;
        font-size: 0.8rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        font-weight: 700;
      }

      .value {
        margin: 10px 0 0;
        font-size: 1.62rem;
        font-weight: 700;
        color: #0f172a;
      }

      .subtitle {
        margin: 8px 0 0;
        color: #475569;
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
