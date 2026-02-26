import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-admin-manage-page',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatCardModule],
  template: `
    <section class="page-shell">
      <h2>Gestion</h2>
      <p>Accès rapide aux ressources de gestion et de paramétrage.</p>

      <div class="page-grid">
        <mat-card>
          <h3>Ressources API</h3>
          <p>Membres, périodes, occurrences, événements et paramètres.</p>
          <a mat-flat-button color="primary" [href]="apiUrl + '/api'" target="_blank" rel="noreferrer">Ouvrir API Platform</a>
        </mat-card>

        <mat-card>
          <h3>EasyAdmin backend</h3>
          <p>Interface d'administration Symfony (restreinte Trésorier/Admin).</p>
          <a mat-flat-button color="primary" [href]="apiUrl + '/admin'" target="_blank" rel="noreferrer">Ouvrir /admin</a>
        </mat-card>

        <mat-card>
          <h3>Endpoints utiles</h3>
          <ul>
            <li><a [href]="apiUrl + '/reports/balance/global'" target="_blank" rel="noreferrer">/reports/balance/global</a></li>
            <li><a [href]="apiUrl + '/reports/balance/category'" target="_blank" rel="noreferrer">/reports/balance/category</a></li>
            <li><a [href]="apiUrl + '/api/members'" target="_blank" rel="noreferrer">/api/members</a></li>
          </ul>
        </mat-card>
      </div>
    </section>
  `,
  styles: [
    `
      ul {
        margin: 0.5rem 0 0;
        padding-left: 1rem;
      }

      li {
        margin: 0.3rem 0;
      }

      a {
        text-decoration: none;
      }
    `
  ]
})
export class AdminManagePageComponent {
  readonly apiUrl = environment.apiBaseUrl;
}
