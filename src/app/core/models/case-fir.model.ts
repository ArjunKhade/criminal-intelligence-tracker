import { Section } from './index';
export const caseStatuses = [
  'Under Investigation',
  'Charge Sheet Filed',
  'Trial Ongoing',
  'Disposed',
] as const;
export interface CaseFir {
  firNumber: string;
  policeStation: string;
  district: string;
  state: string;
  registeredDate: string;
  sections: Section[];
  courtName: string;
  nextHearingDate: string;
  investigatingOfficerId: string;
  accusedIds: string[];
  status: (typeof caseStatuses)[number];
  summary: string;
}
