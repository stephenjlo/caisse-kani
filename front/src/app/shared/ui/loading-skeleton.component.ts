import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-loading-skeleton',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="skeleton" aria-hidden="true">
      <div class="line" *ngFor="let row of rows" [style.width.%]="row"></div>
    </div>
  `,
  styles: [
    `
      .skeleton {
        display: grid;
        gap: 0.55rem;
      }

      .line {
        height: 0.9rem;
        border-radius: 999px;
        background: linear-gradient(90deg, rgba(148, 163, 184, 0.22), rgba(148, 163, 184, 0.38), rgba(148, 163, 184, 0.22));
        background-size: 220% 100%;
        animation: skeleton-loading 1.2s ease-in-out infinite;
      }

      @keyframes skeleton-loading {
        0% {
          background-position: 100% 50%;
        }

        100% {
          background-position: 0 50%;
        }
      }
    `
  ]
})
export class LoadingSkeletonComponent {
  @Input() lines = 4;

  get rows(): number[] {
    return Array.from({ length: this.lines }, (_, index) => 100 - (index % 3) * 12);
  }
}
