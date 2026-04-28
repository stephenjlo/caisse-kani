import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EventOccurrence, ExceptionalEvent } from '../models/domain.model';
import { ApiClientService } from './api-client.service';

export interface CashOutBreakdownInput {
  sourceCategory: 'ORDINARY' | 'EXCEPTIONAL';
  amountSource: number;
}

export interface CashOutInput {
  beneficiaryMemberId: number;
  amount: number;
  dateOperation: string;
  note?: string;
  closeEvent?: boolean;
  breakdowns: CashOutBreakdownInput[];
}

@Injectable({ providedIn: 'root' })
export class EventsApiService {
  constructor(private readonly api: ApiClientService) {}

  getOccurrences(): Observable<EventOccurrence[]> {
    return this.api.getCollection<EventOccurrence>('/api/event_occurrences');
  }

  getExceptionalEvents(): Observable<ExceptionalEvent[]> {
    return this.api.getCollection<ExceptionalEvent>('/api/exceptional_events');
  }

  createExceptionalCashOut(eventId: number, payload: CashOutInput): Observable<{ movementId: number; amount: string; status: string }> {
    return this.api.post<{ movementId: number; amount: string; status: string }>(`/exceptional-events/${eventId}/cash-out`, payload);
  }
}
