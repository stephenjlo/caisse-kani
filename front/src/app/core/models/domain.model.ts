import { ApiResource } from './api.model';

export type MovementType = 'ENTRY' | 'EXIT';
export type SourceCategory = 'ORDINARY' | 'EXCEPTIONAL';

export interface Member extends ApiResource {
  id: number;
  name: string;
  phone?: string | null;
  quartier?: string | null;
  photo?: string | null;
  status: string;
  email?: string | null;
}

export interface EventCategory extends ApiResource {
  id: number;
  code: string;
  label: string;
  active: boolean;
}

export interface Period extends ApiResource {
  id: number;
  code: string;
  status: string;
  dateStart: string;
  dateEnd: string;
}

export interface EventOccurrence extends ApiResource {
  id: number;
  dateOccurrence: string;
  status: string;
  period?: Period;
  series?: {
    id: number;
    amountPerOccurrence?: string;
    category?: EventCategory;
  };
}

export interface ExceptionalEvent extends ApiResource {
  id: number;
  name: string;
  status: string;
  expectedAmountPerMember: string;
  period?: Period;
  category?: EventCategory;
}

export interface PaymentAllocation extends ApiResource {
  id: number;
  amountAllocated: string;
  eventOccurrence?: EventOccurrence;
}

export interface CashOutSourceBreakdown extends ApiResource {
  id: number;
  sourceCategory: SourceCategory;
  amountSource: string;
}

export interface Movement extends ApiResource {
  id: number;
  type: MovementType;
  amount: string;
  dateOperation: string;
  note?: string | null;
  member?: Member;
  eventOccurrence?: EventOccurrence;
  exceptionalEvent?: ExceptionalEvent;
  loan?: Loan;
  paymentAllocations?: PaymentAllocation[];
  cashOutSourceBreakdowns?: CashOutSourceBreakdown[];
}

export interface Loan extends ApiResource {
  id: number;
  amountRequested: string;
  amountApproved?: string | null;
  status: string;
  member?: Member;
}

export interface BalanceSummary {
  entries: string;
  exits: string;
  balance: string;
}

export interface OccurrenceMemberStatus {
  memberId: number;
  memberName: string;
  expectedAmount: string;
  paidAmount: string;
  dueAmount: string;
  aJour: boolean;
}

export interface OccurrenceStatusReport {
  occurrenceId: number;
  dateOccurrence: string;
  expectedPerMember: string;
  expectedTotal: string;
  paidTotal: string;
  dueTotal: string;
  eventBalance?: BalanceSummary;
  members: OccurrenceMemberStatus[];
}

export interface ExceptionalMemberStatus {
  memberId: number;
  memberName: string;
  expectedAmount: string;
  paidAmount: string;
  dueAmount: string;
  creditAmount: string;
}

export interface ExceptionalEventStatusReport {
  eventId: number;
  eventName: string;
  status: string;
  expectedPerMember: string;
  expectedTotal: string;
  paidTotal: string;
  dueTotal: string;
  creditTotal: string;
  eventBalance?: BalanceSummary;
  members: ExceptionalMemberStatus[];
}
