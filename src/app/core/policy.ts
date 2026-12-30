import { OfficerUser, Criminal, Jurisdiction, roles, ApprovalRequest } from './models';

export const APP_CONSTANTS = {
  name: 'Criminal Intelligence and Movement Tracking System',
  shortName: 'NetraTrack',
  subtitle: 'Indian Law Enforcement Criminal Intelligence & Movement Tracking System',
  banner: 'RESTRICTED // LAW ENFORCEMENT SENSITIVE — DEMONSTRATION WITH SYNTHETIC DATA ONLY',
  labels: [
    'Super Admin',
    'SP / DCP',
    'SHO / PI',
    'IO / SI',
    'Beat Constable',
    'Auditor',
  ],
  password: 'Demo@2026',
  languages: ['en-IN', 'hi-IN'],
};

// Each digit indexes the roles array in user.model.ts. Keep these grants in sync with its order.
// 0 = Super Admin, 1 = SP / DCP, 2 = SHO / PI, 3 = IO / SI, 4 = Beat Constable, 5 = Auditor
export const permissions = {
  dashboard: '012345',
  criminals: '012345',
  map: '012345',
  sightings: '012345',
  alerts: '012345',
  analytics: '01235',
  geofences: '012345',
  cases: '01235',
  approvals: '01235',
  'audit-log': '015',
  'admin/users': '01',
  edit: '0123',
  register: '0123',
  status: '0123',
  sight: '1234',
  link: '0123',
  diary: '34',
  review: '12',
  upload: '1234',
  purge: '0',
  zone: '01',
  removeZone: '01',
  pdf: '01235',
  export: '0123',
  post: '0',
  check: '012',
  access: '0123',
  loc: '123',
  fir: '0123',
  compare: '01235',
};

export type Action = keyof typeof permissions;

export function can(u: OfficerUser, a: Action) {
  return !!u?.active && permissions[a].includes(String(roles.indexOf(u.role)));
}

export function covers(j: Jurisdiction, k: Jurisdiction) {
  if (j.scopeLevel === 'National') return true;
  if (j.state !== k.state) return false;
  switch (j.scopeLevel) {
    case 'State':
    case 'Cell':
      return true;
    case 'Zone':
      return !!j.zone && j.zone === k.zone;
    case 'District':
      return !!j.district && j.district === k.district;
    case 'Circle':
      return !!j.subDivision && j.subDivision === k.subDivision && j.district === k.district;
    case 'Station':
      return !!j.policeStationCode && j.policeStationCode === k.policeStationCode;
  }
}

export function visible(u: OfficerUser, c: Criminal) {
  if (!u.active) return false;
  const assigned = u.assigned.includes(c.id),
    local = covers(u.jurisdiction, c.homeJurisdiction);
  switch (u.role) {
    case 'auditor_viewer':
      return assigned;
    case 'constable_field':
      return local && assigned && c.status !== 'Acquitted / Closed' && !c.isSealed;
    case 'io_si':
    case 'sho_pi':
      return local || assigned;
    default:
      return local;
  }
}

export function mayCheck(u: OfficerUser, r: ApprovalRequest) {
  // Evidence deletion and LOC issuance require the SP / DCP role regardless of seniority.
  return (
    can(u, 'check') &&
    u.pisNumber !== r.requestedBy &&
    r.status === 'PENDING' &&
    covers(u.jurisdiction, r.jurisdiction) &&
    (r.requestType === 'DELETE_EVIDENCE' || r.requestType === 'ISSUE_LOC'
      ? u.role === 'sp_cp_dcp'
      : roles.indexOf(u.role) <= roles.indexOf(r.approverRole))
  );
}

export const sensitive = (s: string) => /CDR|IPDR|Bank/.test(s);
export const mask = (s: string) => s.replace(/(?:\d[\s-]*){10,}|[A-Z]{5}\d{4}[A-Z]/gi, '[MASKED]');
