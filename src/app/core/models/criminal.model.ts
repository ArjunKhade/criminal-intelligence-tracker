import { Jurisdiction, SightingPoint } from './index';
export const categories = [
  'Organized Crime / Gang',
  'Cyber Crime',
  'Smuggling / NDPS',
  'Fugitive / PO',
  'Property Crime',
  'Economic Offence',
  'Violent Crime',
  'Terror / UAPA',
] as const;
export const classifications = [
  'History-Sheeter',
  'Proclaimed Offender',
  'Absconding Accused',
  'Habitual Offender',
  'Bail Jumper',
  'Gang Member',
  'Cyber Suspect',
  'NDPS Trafficker',
  'Terror Suspect',
  'Person of Interest',
] as const;
export const threats = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export const statuses = [
  'Wanted / Active',
  'Under Surveillance',
  'Arrested / In Custody',
  'On Bail',
  'Absconding / Lost Contact',
  'Acquitted / Closed',
] as const;
export const warrants = [
  'None',
  'Bailable Warrant',
  'NBW Active',
  'BNSS §84 Proclamation',
  'LOC Issued',
  'Red Corner Notice',
] as const;
export const codes = ['BNS', 'BNSS', 'NDPS', 'UAPA', 'IT_ACT', 'PMLA', 'ARMS_ACT'] as const;
export interface Section {
  code: (typeof codes)[number];
  section: string;
  legacyIpc?: string;
  description: string;
}
export interface AssociateLink {
  associateId: string;
  isExternal: boolean;
  alias: string;
  role: string;
  classification: 'CONFIRMED' | 'PROBABLE' | 'SUSPECTED';
  notes?: string;
  addedBy: string;
  addedAt: string;
  bidirectional: boolean;
}
export interface Criminal {
  id: string;
  alias: string;
  fullName: string;
  fatherOrSpouseName?: string;
  photoUrl?: string;
  classification: (typeof classifications)[number];
  category: (typeof categories)[number];
  gangOrSyndicate: string;
  threatLevel: (typeof threats)[number];
  status: (typeof statuses)[number];
  warrantStatus: (typeof warrants)[number];
  legalSections: Section[];
  linkedFirNumbers: string[];
  homeJurisdiction: Jurisdiction;
  isSealed: boolean;
  identification: {
    marks: string[];
    languages: string[];
    knownVehicles: string[];
    maskedGovtId?: string;
    modusOperandi: string[];
  };
  knownAssociates: AssociateLink[];
  tags: string[];
  history: SightingPoint[];
  lastSeen: string;
}
