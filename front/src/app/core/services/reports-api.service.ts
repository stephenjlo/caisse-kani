import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BalanceSummary,
  ExceptionalEventStatusReport,
  OccurrenceStatusReport
} from '../models/domain.model';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class ReportsApiService {
  constructor(private readonly api: ApiClientService) {}

  getGlobalBalance(): Observable<BalanceSummary> {
    return this.api.get<BalanceSummary>('/reports/balance/global');
  }

  getCategoryBalances(): Observable<Record<string, BalanceSummary>> {
    return this.api.get<Record<string, BalanceSummary>>('/reports/balance/category');
  }

  getMemberBalance(memberId: number): Observable<BalanceSummary> {
    return this.api.get<BalanceSummary>(`/reports/balance/member/${memberId}`);
  }

  getOccurrenceStatus(occurrenceId: number): Observable<OccurrenceStatusReport> {
    return this.api.get<OccurrenceStatusReport>(`/reports/status/occurrence/${occurrenceId}`);
  }

  getExceptionalEventStatus(eventId: number): Observable<ExceptionalEventStatusReport> {
    return this.api.get<ExceptionalEventStatusReport>(`/reports/status/exceptional-event/${eventId}`);
  }
}
