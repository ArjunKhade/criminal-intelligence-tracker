import {
  Alert,
  ApprovalRequest,
  AuditEntry,
  CaseDiaryEntry,
  CaseFir,
  Criminal,
  Evidence,
  Geofence,
  Jurisdiction,
  OfficerUser,
  roles,
  categories,
  caseStatuses,
  classifications,
  threats,
  statuses,
  warrants,
  sources,
  zones,
  SightingPoint,
} from './models';
import { append } from './audit';
import { sensitive } from './policy';
export interface Database {
  officers: OfficerUser[];
  subjects: Criminal[];
  cases: CaseFir[];
  diary: CaseDiaryEntry[];
  evidence: Evidence[];
  fences: Geofence[];
  alerts: Alert[];
  requests: ApprovalRequest[];
  audit: AuditEntry[];
}
const cities: [string, string, number, number][] = [
  ['Mumbai', 'Maharashtra', 19.076, 72.878],
  ['Lonavala', 'Maharashtra', 18.75, 73.4],
  ['Pune', 'Maharashtra', 18.52, 73.86],
  ['Kolhapur', 'Maharashtra', 16.7, 74.24],
  ['Panaji', 'Goa', 15.49, 73.83],
  ['Delhi', 'Delhi NCR', 28.61, 77.21],
  ['Agra', 'Uttar Pradesh', 27.18, 78.01],
  ['Gwalior', 'Madhya Pradesh', 26.21, 78.18],
  ['Nagpur', 'Maharashtra', 21.14, 79.09],
  ['Hyderabad', 'Telangana', 17.38, 78.48],
  ['Chennai', 'Tamil Nadu', 13.08, 80.27],
  ['Bengaluru', 'Karnataka', 12.97, 77.59],
  ['Mangaluru', 'Karnataka', 12.91, 74.85],
  ['Kochi', 'Kerala', 9.93, 76.27],
  ['Kolkata', 'West Bengal', 22.57, 88.36],
  ['Patna', 'Bihar', 25.6, 85.13],
  ['Varanasi', 'Uttar Pradesh', 25.32, 82.97],
  ['Lucknow', 'Uttar Pradesh', 26.85, 80.94],
  ['Jaipur', 'Rajasthan', 26.91, 75.79],
  ['Amritsar', 'Punjab', 31.63, 74.87],
  ['Ahmedabad', 'Gujarat', 23.02, 72.57],
  ['Surat', 'Gujarat', 21.17, 72.83],
];
const paths = [
  [0, 1, 2, 2, 3, 4],
  [21, 0, 2, 2, 8, 9],
  [2, 1, 0, 0, 21, 20],
  [0, 21, 20, 20, 18, 5],
  [5, 6, 7, 7, 8, 9],
  [11, 10, 11, 11, 12, 13],
  [10, 11, 11, 11, 12, 13],
  [14, 15, 16, 16, 17, 6],
  [17, 16, 15, 15, 14, 10],
  [18, 5, 6, 6, 7, 8],
  [19, 5, 18, 18, 20, 21],
  [20, 21, 0, 0, 2, 8],
];
const iso = (hours = 0) => new Date(Date.now() - hours * 36e5).toISOString();
export function seed(): Database {
  const subjects: Criminal[] = paths.map((route, i) => {
    const [district, state] = cities[i === 1 ? 0 : route[0]],
      code = i < 2 ? 'MH-SYN-A' : i === 3 ? 'MH-SYN-B' : 'PS-SYN-' + i;
    const homeJurisdiction: Jurisdiction = {
      state,
      district,
      zone: 'West',
      subDivision: i === 3 ? 'Harbour' : 'Central',
      policeStationCode: code,
      policeStationName: code + ' Demo Station',
      scopeLevel: 'Station',
    };
    const id = 'HS-SYN-' + String(i + 1).padStart(4, '0');
    const history: SightingPoint[] = route
      .map((n, k) => {
        const [city, state, lat, lng] = cities[n],
          source = sources[(i + k) % sources.length];
        return {
          id: id + '-' + k,
          city,
          district: city,
          state,
          lat: +(lat + i * 0.005 + k * 0.001).toFixed(5),
          lng: +(lng + i * 0.003).toFixed(5),
          timestamp: iso([310, 174, 88, 84, 33, 1][k] + i * 2),
          activity: [
            'Departed transit hub',
            'Vehicle at junction',
            'Observed near depot',
            'Left depot',
            'Checkpoint match',
            'Arrival near terminal',
          ][k],
          source,
          confidence: 92 - k * 3,
          loggedByBadge: 'SYN-106',
          legalRefNumber: sensitive(source) ? 'AUTH-SYN-' + i : undefined,
        };
      })
      .reverse();
    return {
      id,
      alias: [
        'BLUE KITE',
        'IRON FOX',
        'SILVER ARC',
        'NIGHT OWL',
        'EMBER',
        'RIVER JACK',
        'MONSOON',
        'ECHO NINE',
        'COPPER',
        'ONYX',
        'FROST',
        'AMBER SKY',
      ][i],
      fullName: [
        'Avir Niral',
        'Reva Tavir',
        'Kiran Meral',
        'Dev Navik',
        'Jiya Taran',
        'Hari Vayal',
        'Ila Zorin',
        'Nir Varun',
        'Tavi Saran',
        'Ravi Setal',
        'Ria Vedik',
        'Ayu Nimra',
      ][i],
      classification: classifications[i % 10],
      category: categories[i % 8],
      gangOrSyndicate: ['Blue Grid', 'Coral Ring', 'Delta Four'][i % 3],
      threatLevel: threats[3 - (i % 4)],
      status: statuses[[0, 3, 2, 1, 0, 4, 2, 0, 1, 2, 3, 0][i]],
      warrantStatus: warrants[[2, 0, 0, 1, 4, 3, 0, 2, 0, 0, 1, 2][i]],
      legalSections: [
        {
          code: 'BNS',
          section: '303',
          legacyIpc: '378',
          description: 'Synthetic training reference',
        },
      ],
      linkedFirNumbers: ['SYN/2026/00' + (Math.floor(i / 2) + 1)],
      homeJurisdiction,
      isSealed: i === 3 || i === 9,
      identification: {
        marks: ['Wrist tattoo'],
        languages: ['Hindi', 'English'],
        knownVehicles: ['MH-04-XX-' + (1200 + i)],
        maskedGovtId: 'XXXX-XXXX-00' + String(i).padStart(2, '0'),
        modusOperandi: ['Transit relay'],
      },
      knownAssociates: [],
      tags: ['Training', 'Corridor ' + i],
      history,
      lastSeen: history[0].timestamp,
    };
  });
  for (const [a, b] of [
    [0, 2],
    [2, 4],
    [4, 6],
    [1, 5],
    [5, 7],
    [7, 10],
    [8, 11],
    [0, 8],
  ])
    for (const [x, y] of [
      [a, b],
      [b, a],
    ])
      subjects[x].knownAssociates.push({
        alias: subjects[y].alias,
        associateId: subjects[y].id,
        isExternal: false,
        role: 'Handler',
        classification: 'PROBABLE',
        addedAt: iso(48),
        addedBy: 'SYN-105',
        bidirectional: true,
      });
  const officers: OfficerUser[] = roles.map((role, i) => ({
    id: 'O' + i,
    pisNumber: 'SYN-' + (101 + i),
    name: [
      'Ira Vedin',
      'Nav Talin',
      'Anvi Sorel',
      'Jai Tarin',
      'Manu Rivan',
      'Veer Inal',
      'Kavi Neelam',
      'Nia Taral',
      'Rai Minar',
    ][i],
    rank: ['Admin', 'DGP', 'DCP', 'ACP', 'SHO', 'SI', 'Analyst', 'HC', 'Auditor'][i],
    unit: [
      'IT Cell',
      'State HQ',
      'Crime Branch',
      'Central Circle',
      'Local Station',
      'Investigation',
      'Cyber Cell',
      'Beat 01',
      'Oversight',
    ][i],
    role,
    jurisdiction: {
      ...subjects[0].homeJurisdiction,
      scopeLevel: (
        [
          'National',
          'State',
          'District',
          'Circle',
          'Station',
          'Station',
          'Cell',
          'Station',
          'State',
        ] as const
      )[i],
    },
    active: true,
    revision: 0,
    assigned: subjects.slice(0, i === 7 ? 1 : 2).map((c) => c.id),
    clearanceLevel:
      i < 2 ? 'TOP_SECRET' : i < 5 ? 'SECRET' : i === 7 ? 'RESTRICTED' : 'CONFIDENTIAL',
  }));
  const cases: CaseFir[] = subjects
    .filter((_, i) => i % 2 === 0)
    .map((c, i) => ({
      firNumber: c.linkedFirNumbers[0],
      policeStation: c.homeJurisdiction.policeStationCode!,
      state: c.homeJurisdiction.state,
      district: c.homeJurisdiction.district!,
      registeredDate: iso(600 + i).slice(0, 10),
      sections: c.legalSections,
      courtName: 'Demo Court ' + (i + 1),
      nextHearingDate: iso(-48 - i * 24).slice(0, 10),
      investigatingOfficerId: 'O5',
      accusedIds: [c.id, subjects[i * 2 + 1].id],
      status: caseStatuses[i % 4],
      summary: 'Synthetic transit inquiry ' + (i + 1),
    }));
  const diary = subjects.map((c, i) => ({
    entryNumber: 'CD-' + i,
    subjectId: c.id,
    firNumber: c.linkedFirNumbers[0],
    content:
      'Reviewed the training checkpoint log at ' +
      c.history[0].city +
      '. Awaiting station confirmation.',
    authorBadge: officers[5].pisNumber,
    authorName: officers[5].name,
    authorRank: 'SI',
    isConfidential: i % 3 === 1,
    tags: ['Review'],
    createdAt: iso(i + 1),
  }));
  const evidence: Evidence[] = subjects
    .slice(0, 7)
    .map((c, i) => ({
      id: 'E-' + i,
      subjectId: c.id,
      firNumber: c.linkedFirNumbers[0],
      fileName: 'training-' + i + '.txt',
      fileType: 'DOCUMENT',
      fileSize: 3,
      mimeType: 'text/plain',
      sha256Hash: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
      seizureMemoNo: 'SM-SYN-' + i,
      malkhanaLockerId: 'B-' + i,
      bsaSection63CertAttached: i % 2 === 0,
      custodyChain: [
        {
          fromOfficer: 'SYN-106',
          toOfficer: 'SYN-105',
          timestamp: iso(8),
          purpose: 'Intake',
          sealIntact: true,
        },
      ],
      description: 'Training file containing abc',
      uploadedBy: 'SYN-106',
      uploadedAt: iso(9),
      tags: [],
    }));
  const fences: Geofence[] = [
    'Mumbai Port • JNPT',
    'Delhi IGI Airport',
    'Wagah border buffer',
    'Mangaluru coastal watch',
    'Hyderabad bail exclusion',
  ].map((name, i) => ({
    id: 'Z-' + i,
    name,
    zoneType: zones[[0, 2, 1, 0, 3][i]],
    shape: i === 3 ? 'polygon' : 'circle',
    coordinates:
      i === 3
        ? [
            { lat: 12.8, lng: 74.8 },
            { lat: 13, lng: 74.8 },
            { lat: 12.91, lng: 75 },
          ]
        : undefined,
    center: [
      { lat: 18.95, lng: 72.95 },
      { lat: 28.55, lng: 77.1 },
      { lat: 31.6, lng: 74.57 },
      undefined,
      { lat: 17.38, lng: 78.48 },
    ][i],
    radius: 18000,
    color: i === 4 ? '#ef4444' : '#ea8e11',
    assignedSubjectIds: i === 4 ? [subjects[1].id] : [],
    jurisdiction: subjects[[0, 4, 10, 5, 1][i]].homeJurisdiction,
    active: true,
    createdBy: 'SYN-103',
    createdAt: iso(360),
    description: 'Synthetic exercise perimeter',
  }));
  const alerts: Alert[] = subjects
    .slice(0, 9)
    .map((c, i) => ({
      id: 'A-' + i,
      subjectId: c.id,
      subjectAlias: c.alias,
      type: i === 1 ? 'BAIL_VIOLATION' : 'SIGHTING',
      severity: i === 1 ? 'CRITICAL' : i % 2 ? 'WARNING' : 'INFO',
      message:
        i === 1
          ? 'Hyderabad bail exclusion • entry detected'
          : 'Checkpoint update • ' + c.history[0].city,
      jurisdiction: c.homeJurisdiction,
      timestamp: iso(i + 1),
      read: false,
    }));
  const requests: ApprovalRequest[] = subjects
    .slice(0, 3)
    .map((c, i) => ({
      id: 'R-' + i,
      subjectId: c.id,
      requestType: (['ISSUE_LOC', 'STATUS_OVERRIDE', 'DELETE_EVIDENCE'] as const)[i],
      value: [warrants[4], statuses[1], evidence[2].id][i],
      requestedBy: i === 2 ? 'SYN-101' : 'SYN-106',
      approverRole: (['dgp_igp', 'sho_pi', 'sp_cp_dcp'] as const)[i],
      status: 'PENDING',
      justification: [
        'Review synthetic travel watch proposal',
        'Review following station update',
        'Remove duplicate training exhibit',
      ][i],
      createdAt: iso(i + 5),
      jurisdiction: c.homeJurisdiction,
    }));
  const audit: AuditEntry[] = [];
  for (let i = 18; i > 0; i--)
    append(
      audit,
      officers[i % 9],
      i % 2 ? 'LOGIN' : 'LOGOUT',
      'Training session',
      undefined,
      iso(i * 24),
    );
  return { subjects, officers, cases, diary, evidence, fences, alerts, requests, audit };
}
