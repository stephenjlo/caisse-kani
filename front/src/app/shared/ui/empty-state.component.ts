import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="empty-state" role="status" aria-live="polite">
      <p class="title">{{ title }}</p>
      <p class="description">{{ description }}</p>
    </div>
  `,
  styles: [
    `
      .empty-state {
        border: 1px dashed rgba(148, 163, 184, 0.5);
        border-radius: 12px;
        padding: 1rem;
        text-align: center;
        background: rgba(248, 250, 252, 0.7);
      }

      .title {
        margin: 0;
        font-weight: 700;
        color: #0f172a;
      }

      .description {
        margin: 0.3rem 0 0;
        color: #475569;
      }
    `
  ]
})
export class EmptyStateComponent {
  @Input() title = 'Aucune donnée disponible';
  @Input() description = 'Les informations apparaîtront ici dès qu\'elles seront disponibles.';
}
