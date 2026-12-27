import { Jurisdiction, Point } from './index';
export const zones = [
  'Exclusion / High Security',
  'Border Buffer',
  'Airport / Port Watch',
  'Bail Restriction',
  'Court / Witness Protection',
  'Police Station Boundary',
] as const;
export interface Geofence {
  id: string;
  name: string;
  zoneType: (typeof zones)[number];
  shape: 'polygon' | 'circle';
  coordinates?: Point[];
  center?: Point;
  radius?: number;
  color: string;
  assignedSubjectIds?: string[];
  jurisdiction: Jurisdiction;
  active: boolean;
  createdBy: string;
  createdAt: string;
  description: string;
}
