import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Movement } from '../models/domain.model';
import { ApiClientService } from './api-client.service';

export interface RecordPaymentInput {
  memberId: number;
  amount: number;
  dateOperation: string;
  note?: string;
}

@Injectable({ providedIn: 'root' })
export class MovementsApiService {
  constructor(private readonly api: ApiClientService) {}

  getOwnMovements(): Observable<Movement[]> {
    return this.api.getCollection<Movement>('/api/movements', {
      'order[dateOperation]': 'desc'
    });
  }

  recordOrdinaryPayment(input: RecordPaymentInput & { occurrenceId: number; fifoCatchup?: boolean }): Observable<Movement> {
    return this.api.post<Movement>('/api/movements', {
      type: 'ENTRY',
      amount: input.amount,
      dateOperation: input.dateOperation,
      member: this.api.toIri('members', input.memberId),
      eventOccurrence: this.api.toIri('event_occurrences', input.occurrenceId),
      note: input.note ?? `Paiement ordinaire (FIFO ${input.fifoCatchup === false ? 'OFF' : 'ON'})`
    });
  }

  recordExceptionalPayment(input: RecordPaymentInput & { exceptionalEventId: number }): Observable<Movement> {
    return this.api.post<Movement>('/api/movements', {
      type: 'ENTRY',
      amount: input.amount,
      dateOperation: input.dateOperation,
      member: this.api.toIri('members', input.memberId),
      exceptionalEvent: this.api.toIri('exceptional_events', input.exceptionalEventId),
      note: input.note ?? 'Paiement exceptionnel'
    });
  }
}
