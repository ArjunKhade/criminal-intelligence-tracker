import { PoliceRole } from './index';
export type AuditEntry = Readonly<{
  prevHash: string;
  entryHash: string;
  userId: string;
  pisNumber: string;
  username: string;
  role: PoliceRole;
  state: string;
  district?: string;
  stationCode: string;
  action:
    | 'LOGIN'
    | 'LOGOUT'
    | 'MFA_VERIFY'
    | 'DOSSIER_VIEW'
    | 'SEALED_BREAK_GLASS'
    | 'SUBJECT_CREATE'
    | 'SUBJECT_UPDATE'
    | 'LOCATION_ADD'
    | 'ASSOCIATE_ADD'
    | 'ASSOCIATE_REMOVE'
    | 'STATUS_CHANGE'
    | 'CASE_DIARY_ADD'
    | 'EVIDENCE_UPLOAD'
    | 'EVIDENCE_VERIFY'
    | 'EVIDENCE_DELETE_REQ'
    | 'EVIDENCE_DELETE_APPROVED'
    | 'GEOFENCE_CREATE'
    | 'GEOFENCE_EDIT'
    | 'GEOFENCE_DELETE'
    | 'APPROVAL_DECISION'
    | 'EXPORT_PDF'
    | 'EXPORT_CSV'
    | 'EXPORT_GEOJSON'
    | 'USER_ROLE_CHANGE'
    | 'REQUEST'
    | 'FIR_UPDATE'
    | 'CUSTODY_TRANSFER'
    | 'DISPATCH';
  details: string;
  reason?: string;
  ipAddress: string;
  timestamp: string;
}>;
