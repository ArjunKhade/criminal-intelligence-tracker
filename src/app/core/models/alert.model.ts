import { Jurisdiction, Point } from './index';
export interface Alert {
  id: string;
  subjectId: string;
  subjectAlias: string;
  type:
    | 'SIGHTING'
    | 'GEOFENCE_BREACH'
    | 'BAIL_VIOLATION'
    | 'LOC_HIT'
    | 'ANPR_MATCH'
    | 'ASSOCIATE_CONTACT'
    | 'WARRANT_UPDATE'
    | 'SEALED_ACCESS'
    | 'SYSTEM';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  message: string;
  location?: Point;
  jurisdiction: Jurisdiction;
  timestamp: string;
  read: boolean;
  acknowledgedBy?: string;
  dispatchedToPcr?: boolean;
}
