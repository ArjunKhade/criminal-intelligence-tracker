export const sources = [
  'CCTV / Smart City',
  'ANPR',
  'FASTag / Toll',
  'CDR / Tower Dump',
  'IPDR / Cyber',
  'Hotel / Lodge (Form C)',
  'Railway / PNR',
  'Airport / LOC',
  'Beat Constable',
  'Informant (Masked)',
  'Bank / UPI Trail',
  'ERSS 112',
] as const;
export interface Point {
  lat: number;
  lng: number;
}
export interface SightingPoint extends Point {
  id: string;
  city: string;
  district: string;
  state: string;
  policeStationCode?: string;
  timestamp: string;
  activity: string;
  vehiclePlate?: string;
  source: (typeof sources)[number];
  legalRefNumber?: string;
  confidence: number;
  loggedByBadge: string;
}
