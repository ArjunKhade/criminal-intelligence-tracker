export const roles = [
  'super_admin',
  'dgp_igp',
  'sp_cp_dcp',
  'dsp_acp',
  'sho_pi',
  'io_si',
  'cyber_analyst',
  'constable_field',
  'auditor_viewer',
] as const;
export type PoliceRole = (typeof roles)[number];
export interface Jurisdiction {
  state: string;
  zone?: string;
  district?: string;
  subDivision?: string;
  policeStationCode?: string;
  policeStationName?: string;
  scopeLevel: 'National' | 'State' | 'Zone' | 'District' | 'Circle' | 'Station' | 'Cell';
}
export interface OfficerUser {
  id: string;
  name: string;
  pisNumber: string;
  role: PoliceRole;
  rank: string;
  unit: string;
  jurisdiction: Jurisdiction;
  clearanceLevel: 'RESTRICTED' | 'CONFIDENTIAL' | 'SECRET' | 'TOP_SECRET';
  assigned: string[];
  active: boolean;
  revision: number;
  lastLogin?: string;
}
export interface AuthSession {
  userId: string;
  revision: number;
  lastLogin: string;
  mfaVerified: boolean;
  token: string;
}
