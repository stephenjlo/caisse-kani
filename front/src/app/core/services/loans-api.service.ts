import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Loan } from '../models/domain.model';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class LoansApiService {
  constructor(private readonly api: ApiClientService) {}

  requestLoan(amountRequested: number, reason: string): Observable<{ loanId: number; status: string }> {
    return this.api.post<{ loanId: number; status: string }>('/loans/request', {
      amountRequested,
      reason
    });
  }

  listLoans(): Observable<Loan[]> {
    return this.api.getCollection<Loan>('/api/loans', {
      'order[id]': 'desc'
    });
  }

  approveLoan(loanId: number, approved: boolean, amountApproved?: number): Observable<unknown> {
    return this.api.post(`/loans/${loanId}/approve`, { approved, amountApproved });
  }

  disburseLoan(loanId: number, periodId: number, dateOperation: string, note?: string): Observable<unknown> {
    return this.api.post(`/loans/${loanId}/disburse`, { periodId, dateOperation, note });
  }

  repayLoan(loanId: number, amount: number, periodId: number, dateOperation: string, note?: string): Observable<unknown> {
    return this.api.post(`/loans/${loanId}/repay`, { amount, periodId, dateOperation, note });
  }
}
