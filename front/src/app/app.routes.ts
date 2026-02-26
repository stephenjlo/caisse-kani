import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { LoginPageComponent } from './features/public/login-page.component';
import { MemberDashboardPageComponent } from './features/member/pages/member-dashboard-page.component';
import { MemberStatementPageComponent } from './features/member/pages/member-statement-page.component';
import { MemberOccurrencesStatusPageComponent } from './features/member/pages/member-occurrences-status-page.component';
import { MemberExceptionalStatusPageComponent } from './features/member/pages/member-exceptional-status-page.component';
import { MemberLoansPageComponent } from './features/member/pages/member-loans-page.component';
import { AdminDashboardPageComponent } from './features/admin/pages/admin-dashboard-page.component';
import { AdminMovementsPageComponent } from './features/admin/pages/admin-movements-page.component';
import { AdminCashOutPageComponent } from './features/admin/pages/admin-cashout-page.component';
import { AdminManagePageComponent } from './features/admin/pages/admin-manage-page.component';

export const routes: Routes = [
  { path: 'login', component: LoginPageComponent },
  {
    path: 'member',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ROLE_MEMBER'] },
    children: [
      { path: 'dashboard', component: MemberDashboardPageComponent },
      { path: 'statement', component: MemberStatementPageComponent },
      { path: 'occurrences', component: MemberOccurrencesStatusPageComponent },
      { path: 'exceptional-events', component: MemberExceptionalStatusPageComponent },
      { path: 'loans', component: MemberLoansPageComponent },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ROLE_TREASURER', 'ROLE_ADMIN'] },
    children: [
      { path: 'dashboard', component: AdminDashboardPageComponent },
      { path: 'movements', component: AdminMovementsPageComponent },
      { path: 'cash-out', component: AdminCashOutPageComponent },
      { path: 'manage', component: AdminManagePageComponent },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' }
];
