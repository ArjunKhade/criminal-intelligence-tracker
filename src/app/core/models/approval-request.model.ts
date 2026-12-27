import { Criminal, Jurisdiction, PoliceRole } from './index';
export interface ApprovalRequest {
  id: string;
  requestType:
    | 'DELETE_EVIDENCE'
    | 'ISSUE_LOC'
    | 'CLOSE_DOSSIER'
    | 'CROSS_STATE_ACCESS'
    | 'STATUS_OVERRIDE'
    | 'NEW_SUBJECT_APPROVAL'
    | 'GEOFENCE_CHANGE';
  subjectId?: string;
  requestedBy: string;
  approverRole: PoliceRole;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  justification: string;
  decisionNotes?: string;
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
  jurisdiction: Jurisdiction;
  draft?: Criminal;
  value?: string;
}
