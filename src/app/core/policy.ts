import { OfficerUser, Criminal, Jurisdiction, roles, ApprovalRequest } from './models';
export const APP_CONSTANTS = {
  name: 'NetraTrack',
  subtitle: 'Indian Law Enforcement Criminal Intelligence & Movement Tracking System',
  banner: 'RESTRICTED // LAW ENFORCEMENT SENSITIVE — DEMONSTRATION WITH SYNTHETIC DATA ONLY',
  labels: [
    'Super Admin',
    'DGP / IGP',
    'SP / DCP',
    'DSP / ACP',
    'SHO / PI',
    'IO / SI',
    'Cyber Analyst',
    'Beat Constable',
    'Auditor',
  ],
  password: 'Demo@2026',
  languages: ['en-IN', 'hi-IN'],
};
export const permissions = {
  dashboard: '012345678',
  criminals: '012345678',
  map: '012345678',
  analytics: '01234568',
  geofences: '012345678',
  cases: '01234568',
  approvals: '01234568',
  'audit-log': '0128',
  'admin/users': '012',
  edit: '0123456',
  register: '012345',
  status: '012345',
  sight: '234567',
  link: '0123456',
  diary: '4567',
  review: '1234',
  upload: '234567',
  purge: '0',
  zone: '0123',
  removeZone: '012',
  pdf: '01234568',
  export: '0123456',
  post: '0',
  check: '01234',
  access: '0123456',
  loc: '23456',
  fir: '012345',
  compare: '01234568',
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
    case 'cyber_analyst':
      return assigned || (local && c.category === 'Cyber Crime');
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
  return (
    can(u, 'check') &&
    u.pisNumber !== r.requestedBy &&
    r.status === 'PENDING' &&
    covers(u.jurisdiction, r.jurisdiction) &&
    (r.requestType === 'DELETE_EVIDENCE'
      ? ['sp_cp_dcp', 'dgp_igp'].includes(u.role)
      : r.requestType === 'ISSUE_LOC'
        ? u.role === 'dgp_igp'
        : roles.indexOf(u.role) <= roles.indexOf(r.approverRole))
  );
}
export const sensitive = (s: string) => /CDR|IPDR|Bank/.test(s);
export const mask = (s: string) => s.replace(/(?:\d[\s-]*){10,}|[A-Z]{5}\d{4}[A-Z]/gi, '[MASKED]');
