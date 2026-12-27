import type { Observable } from 'rxjs';
import type { CaseFir, Alert } from './models';
export interface AuthorityContext {
  requestId: string;
  purpose: string;
  authorityRef: string;
  caseId: string;
  expiresAt: string;
}
export interface AgencyAdapters {
  cctns: { readFir: (context: AuthorityContext) => Observable<CaseFir> };
  icjs: { caseUpdates: (context: AuthorityContext) => Observable<Partial<CaseFir>> };
  eCourts: {
    hearing: (
      context: AuthorityContext,
    ) => Observable<Pick<CaseFir, 'courtName' | 'nextHearingDate'>>;
  };
  vahanSarathi: { maskedReference: (context: AuthorityContext) => Observable<string> };
  authorizedQueryRegister: {
    record: (context: AuthorityContext, source: string, outcome: string) => Observable<void>;
  };
  erss112: {
    confirmDispatch: (context: AuthorityContext, alert: Alert) => Observable<{ receipt: string }>;
  };
}
