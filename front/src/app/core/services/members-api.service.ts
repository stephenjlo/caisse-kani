import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Member } from '../models/domain.model';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class MembersApiService {
  constructor(private readonly api: ApiClientService) {}

  getMembers(): Observable<Member[]> {
    return this.api.getCollection<Member>('/api/members');
  }

  getMember(id: number): Observable<Member> {
    return this.api.get<Member>(`/api/members/${id}`);
  }
}
