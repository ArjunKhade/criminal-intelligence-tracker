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
  Section,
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
  ['Thane', 'Maharashtra', 19.218, 72.978],
  ['Nashik', 'Maharashtra', 19.997, 73.789],
];

// Each row matches the profile at the same index. City indices run from oldest to newest.
// Repeated cities give the dwell detector two observations several hours apart.
const paths = [
  [0, 1, 2, 2, 3, 4], // 0: BLUE KITE (Mumbai -> Goa)
  [21, 0, 2, 2, 8, 9], // 1: IRON FOX (Surat -> Hyderabad)
  [2, 1, 0, 0, 21, 20], // 2: SILVER ARC (Pune -> Ahmedabad)
  [0, 21, 20, 20, 18, 5], // 3: NIGHT OWL (Mumbai -> Delhi, sealed)
  [5, 6, 7, 7, 8, 9], // 4: EMBER (Delhi -> Hyderabad)
  [11, 10, 11, 11, 12, 13], // 5: RIVER JACK (Bengaluru -> Kochi)
  [10, 11, 11, 11, 12, 13], // 6: MONSOON (Chennai -> Kochi)
  [14, 15, 16, 16, 17, 6], // 7: ECHO NINE (Kolkata -> Agra)
  [17, 16, 15, 15, 14, 10], // 8: COPPER (Lucknow -> Chennai)
  [18, 5, 6, 6, 7, 8], // 9: ONYX (Jaipur -> Nagpur, sealed)
  [19, 5, 18, 18, 20, 21], // 10: FROST (Amritsar -> Surat)
  [20, 21, 0, 0, 2, 8], // 11: AMBER SKY (Ahmedabad -> Nagpur)
  [0, 22, 23, 23, 2, 0], // 12: RED HAWK (Mumbai -> Thane -> Nashik -> Pune -> Mumbai)
  [22, 0, 1, 1, 2, 3], // 13: BLACK TIDE (Thane -> Mumbai -> Lonavala -> Pune -> Kolhapur)
  [0, 22, 0, 21, 22, 0], // 14: JACKAL (Mumbai/Thane local circuit)
];

const profiles: {
  alias: string;
  fullName: string;
  father: string;
  gang: string;
  marks: string[];
  langs: string[];
  plates: string[];
  mo: string[];
  tags: string[];
  legal: Section;
  activities: string[];
}[] = [
  {
    alias: 'BLUE KITE',
    fullName: 'Rohan Kulkarni',
    father: 'S. Kulkarni',
    gang: 'Western Freight Ring',
    marks: ['Crescent scar on left forearm', 'Small birthmark below jaw'],
    langs: ['Marathi', 'Hindi', 'English'],
    plates: ['MH-04-KT-4821', 'GA-07-N-1920'],
    mo: ['Inter-state transit relay', 'Burner SIM rotation at toll plazas'],
    tags: ['Transit-Relay', 'NH-48 Corridor', 'High-Priority'],
    legal: {
      code: 'BNS',
      section: '303',
      legacyIpc: '378',
      description: 'Organized property theft & stolen transit goods',
    },
    activities: [
      'Departed Sewri warehouse hub',
      'ANPR match at Khandala expressway plaza',
      'Observed near Swargate goods depot',
      'Departed depot after 4-hour halt',
      'Highway checkpoint verification on NH-48',
      'Arrival logged near Panaji ferry terminal',
    ],
  },
  {
    alias: 'IRON FOX',
    fullName: 'Meera Deshmukh',
    father: 'V. Deshmukh',
    gang: 'Deccan Mule Network',
    marks: ['Tattoo dot near right wrist'],
    langs: ['Marathi', 'Hindi', 'Gujarati', 'Telugu'],
    plates: ['GJ-05-BT-7742', 'TS-09-EK-3310'],
    mo: ['UPI mule account layering', 'Fake lodge check-ins via forged IDs'],
    tags: ['Cyber-Mule', 'Bail-Watch', 'Fin-Fraud'],
    legal: {
      code: 'IT_ACT',
      section: '66D',
      legacyIpc: '420',
      description: 'Cheating by personation using computer resources',
    },
    activities: [
      'IP trace matched Surat textile hub',
      'Vehicle spotted entering Dahisar toll',
      'Logged near Pune station lodge',
      'Left lodge ahead of scheduled check',
      'FASTag ping at Nagpur outer ring',
      'Arrival near Hyderabad bail-exclusion boundary',
    ],
  },
  {
    alias: 'SILVER ARC',
    fullName: 'Prakash Sawant',
    father: 'M. Sawant',
    gang: 'Western Freight Ring',
    marks: ['Chipped upper incisor', 'Surgical scar on right knee'],
    langs: ['Marathi', 'Hindi'],
    plates: ['MH-12-PQ-6093'],
    mo: ['Clone number-plate logistics', 'Late-night godown swaps'],
    tags: ['Clone-Plate', 'Logistics', 'NH-48 Corridor'],
    legal: {
      code: 'BNS',
      section: '317',
      legacyIpc: '411',
      description: 'Dishonestly receiving stolen property across districts',
    },
    activities: [
      'Left Hadapsar industrial shed',
      'Expressway fuel halt at Lonavala',
      'Spotted at Vashi transport yard',
      'Second sighting near Airoli bridge',
      'Cleared Bharuch toll under cloned plate',
      'Parked vehicle logged at Ahmedabad ring road',
    ],
  },
  {
    alias: 'NIGHT OWL',
    fullName: 'Vikramaditya Rao',
    father: 'K. Rao',
    gang: 'Harbour Syndicate',
    marks: ['Burn scar on left shoulder'],
    langs: ['Hindi', 'English', 'Marathi'],
    plates: ['MH-01-DF-9088', 'DL-03-CA-4412'],
    mo: ['Cross-border hawala facilitation', 'Encrypted VoIP relay'],
    tags: ['Sealed', 'Hawala', 'Cross-State'],
    legal: {
      code: 'PMLA',
      section: '3',
      legacyIpc: '120B',
      description: 'Offence of money laundering & proceeds layering',
    },
    activities: [
      'Harbour terminal sighting logged',
      'Transient stop at Surat bypass',
      'Observed near Ahmedabad commercial complex',
      'Departed office block with courier',
      'Lodge Form-C entry near Jaipur',
      'Inbound movement toward New Delhi NCR',
    ],
  },
  {
    alias: 'EMBER',
    fullName: 'Ananya Verma',
    father: 'R. Verma',
    gang: 'Capital Cyber Cell Ring',
    marks: ['Small scar near left eyebrow'],
    langs: ['Hindi', 'English'],
    plates: ['DL-08-CK-9012', 'UP-80-BN-5531'],
    mo: ['OTP phishing & SIM-swap rings', 'Coordinated ATM cash-outs'],
    tags: ['SIM-Swap', 'ATM-Cashout', 'LOC-Active'],
    legal: {
      code: 'IT_ACT',
      section: '66C',
      legacyIpc: '419',
      description: 'Identity theft & unauthorized digital credential use',
    },
    activities: [
      'Tower dump near Karol Bagh hub',
      'Cash-out alert at Agra ATM cluster',
      'Train manifest check at Gwalior junction',
      'Left station retiring room',
      'Highway ANPR hit outside Nagpur',
      'Device ping near Secunderabad terminal',
    ],
  },
  {
    alias: 'RIVER JACK',
    fullName: 'Karthik Nair',
    father: 'P. Nair',
    gang: 'Malabar Coastal Ring',
    marks: ['Anchor tattoo on right forearm'],
    langs: ['Malayalam', 'Kannada', 'English', 'Hindi'],
    plates: ['KA-03-MN-2714', 'KL-07-BX-8834'],
    mo: ['Coastal vessel cargo transfers', 'Highway night movement'],
    tags: ['Coastal', 'NDPS-Watch', 'Southern-Grid'],
    legal: {
      code: 'NDPS',
      section: '20',
      legacyIpc: '120B',
      description: 'Illegal inter-state possession and transport of contraband',
    },
    activities: [
      'Left Yeshwanthpur logistics hub',
      'Spotted at Koyambedu bus depot',
      'Returned to Bengaluru east corridor',
      'Brief halt near Peenya industrial estate',
      'Coastal check-post alert near Mangaluru',
      'Ferry wharf sighting at Ernakulam',
    ],
  },
  {
    alias: 'MONSOON',
    fullName: 'Divya Krishnan',
    father: 'S. Krishnan',
    gang: 'Malabar Coastal Ring',
    marks: ['Silver mole on left cheek'],
    langs: ['Tamil', 'Kannada', 'Malayalam', 'English'],
    plates: ['TN-09-CR-1145'],
    mo: ['Courier parcel masking', 'Multiple secondary UPI wallets'],
    tags: ['Courier', 'Coastal', 'Southern-Grid'],
    legal: {
      code: 'NDPS',
      section: '29',
      legacyIpc: '120B',
      description: 'Abetment and criminal conspiracy in trafficking chain',
    },
    activities: [
      'Dispatched parcel at Chennai depot',
      'Arrived Bengaluru Majestic terminal',
      'Met intermediary near bus bay',
      'Departed city via NH-75',
      'Toll capture near Mangaluru port road',
      'Check-in verified near Kochi backwaters',
    ],
  },
  {
    alias: 'ECHO NINE',
    fullName: 'Sourav Banerjee',
    father: 'A. Banerjee',
    gang: 'Eastern Corridor Crew',
    marks: ['Missing tip on left ring finger'],
    langs: ['Bengali', 'Hindi', 'English'],
    plates: ['WB-02-AK-3409', 'BR-01-DL-6621'],
    mo: ['Fake invoice shell companies', 'Rail parcel consignments'],
    tags: ['Shell-Firm', 'Rail-Corridor', 'Eastern-Hub'],
    legal: {
      code: 'BNS',
      section: '318',
      legacyIpc: '420',
      description: 'Commercial cheating & forged consignment papers',
    },
    activities: [
      'CCTV capture at Howrah cargo yard',
      'Rail transit logged at Patna junction',
      'Warehouse entry near Varanasi bypass',
      'Departed godown with two parcels',
      'Lodge check-in near Lucknow Charbagh',
      'Sighting near Agra expressway plaza',
    ],
  },
  {
    alias: 'COPPER',
    fullName: 'Imran Qureshi',
    father: 'S. Qureshi',
    gang: 'Eastern Corridor Crew',
    marks: ['Faint scar on right palm'],
    langs: ['Hindi', 'Urdu', 'English'],
    plates: ['UP-32-FJ-7890'],
    mo: ['Illegal arms transit parts', 'Split cash couriers'],
    tags: ['Arms-Watch', 'Inter-State'],
    legal: {
      code: 'ARMS_ACT',
      section: '25',
      legacyIpc: '120B',
      description: 'Unlawful possession and transit of prohibited arms',
    },
    activities: [
      'Spotted near Lucknow transport nagar',
      'Brief stop at Varanasi outer checkpoint',
      'Rail platform verification at Patna',
      'Left station cloakroom',
      'Entered Kolkata freight zone',
      'Arrival trace at Chennai central corridor',
    ],
  },
  {
    alias: 'ONYX',
    fullName: 'Harshvardhan Rathore',
    father: 'D. Rathore',
    gang: 'Desert Highway Syndicate',
    marks: ['Sword-shaped scar on right forearm'],
    langs: ['Hindi', 'Rajasthani', 'English'],
    plates: ['RJ-14-GH-5023'],
    mo: ['Highway extortion & hijacking', 'Encrypted sat-app coordination'],
    tags: ['Sealed', 'Extortion', 'Highway'],
    legal: {
      code: 'UAPA',
      section: '18',
      legacyIpc: '120B',
      description: 'Conspiracy reference — synthetic exercise dossier',
    },
    activities: [
      'Observed near Jaipur transport plaza',
      'FASTag alert on Delhi-Jaipur highway',
      'Lodge sighting near Agra cantt',
      'Left lodge after 4-hour stay',
      'Gwalior checkpoint cross-check',
      'Outbound ping near Nagpur ring road',
    ],
  },
  {
    alias: 'FROST',
    fullName: 'Gurpreet Singh',
    father: 'H. Singh',
    gang: 'Northern Border Ring',
    marks: ['Birthmark on right temple'],
    langs: ['Punjabi', 'Hindi', 'English'],
    plates: ['PB-02-DE-7192', 'GJ-01-KL-4008'],
    mo: ['Cross-border contraband routing', 'Multi-driver truck relays'],
    tags: ['Border-Watch', 'Truck-Relay'],
    legal: {
      code: 'NDPS',
      section: '21',
      legacyIpc: '120B',
      description: 'Contraband smuggling along border transit corridors',
    },
    activities: [
      'Check-post sighting near Amritsar',
      'Entered Delhi wholesale market zone',
      'Fuel stop on Jaipur bypass',
      'Driver swap reported near highway motel',
      'ANPR match at Ahmedabad bypass',
      'Arrival near Surat textile corridor',
    ],
  },
  {
    alias: 'AMBER SKY',
    fullName: 'Nisha Patel',
    father: 'B. Patel',
    gang: 'Western Freight Ring',
    marks: ['Small star tattoo behind right ear'],
    langs: ['Gujarati', 'Hindi', 'Marathi', 'English'],
    plates: ['GJ-01-RC-8824', 'MH-31-AB-9210'],
    mo: ['Hawala cash collection points', 'Corporate car rentals'],
    tags: ['Hawala', 'Rental-Fleet'],
    legal: {
      code: 'PMLA',
      section: '4',
      legacyIpc: '409',
      description: 'Punishment for money-laundering network operations',
    },
    activities: [
      'Rental SUV pickup at Ahmedabad',
      'Toll capture at Surat expressway',
      'Brief meeting at Mumbai Bandra Kurla',
      'Left parking bay after 4 hours',
      'Spotted at Pune Wakad junction',
      'Arrival verified near Nagpur MIHAN',
    ],
  },
  {
    alias: 'RED HAWK',
    fullName: 'Sameer Jadhav',
    father: 'R. Jadhav',
    gang: 'Western Freight Ring',
    marks: ['Thick scar above right knee'],
    langs: ['Marathi', 'Hindi'],
    plates: ['MH-04-GH-2104'],
    mo: ['Night burglary & stolen bikes', 'Rapid suburban transit'],
    tags: ['Suburban', 'Auto-Theft', 'Mumbai-Zone'],
    legal: {
      code: 'BNS',
      section: '305',
      legacyIpc: '380',
      description: 'Theft in dwelling house / commercial unit',
    },
    activities: [
      'CCTV capture at Dadar station plaza',
      'Vehicle scanned at Thane Ghodbunder road',
      'Halt recorded near Nashik Dwarka circle',
      'Departed Nashik repair garage',
      'ANPR alert near Pune Chakan MIDC',
      'Returned to Mumbai eastern corridor',
    ],
  },
  {
    alias: 'BLACK TIDE',
    fullName: 'Deepika Shinde',
    father: 'V. Shinde',
    gang: 'Deccan Mule Network',
    marks: ['Floral henna scar on left wrist'],
    langs: ['Marathi', 'Hindi', 'English'],
    plates: ['MH-03-CL-5471'],
    mo: ['Online task-scam call centers', 'SIM card pooling'],
    tags: ['Cyber-Fraud', 'Task-Scam', 'Mumbai-Zone'],
    legal: {
      code: 'IT_ACT',
      section: '66D',
      legacyIpc: '420',
      description: 'Digital impersonation & investment scam network',
    },
    activities: [
      'IP log traced to Thane Wagle Estate',
      'SIM purchase flagged at Andheri West',
      'Checked into Lonavala villa',
      'Left villa after 4-hour meeting',
      'Tower dump near Hinjewadi IT park',
      'Withdrawal flagged near Kolhapur bank',
    ],
  },
  {
    alias: 'JACKAL',
    fullName: 'Faisal Shaikh',
    father: 'A. Shaikh',
    gang: 'Harbour Syndicate',
    marks: ['Vertical scar along chin'],
    langs: ['Marathi', 'Hindi', 'Urdu'],
    plates: ['MH-43-BR-3319'],
    mo: ['Harbour scrap smuggling', 'Duplicate weighbridge slips'],
    tags: ['Port-Watch', 'Smuggling', 'Mumbai-Zone'],
    legal: {
      code: 'BNS',
      section: '336',
      legacyIpc: '465',
      description: 'Forgery of cargo clearance records',
    },
    activities: [
      'Entry scan at Sewri dockyard gate',
      'Truck weighed near Thane Creek bridge',
      'Sighting near JNPT Nhava Sheva bypass',
      'Transit stop at Surat ring road',
      'Returned to Thane Bhiwandi godown',
      'Evening check near Mumbai eastern freeway',
    ],
  },
];

const iso = (hours = 0) => new Date(Date.now() - hours * 36e5).toISOString();

export function seed(): Database {
  const subjects: Criminal[] = paths.map((route, i) => {
    const p = profiles[i];
    const isMumbaiExtra = i >= 12;
    const [district, state] = isMumbaiExtra
      ? ['Mumbai', 'Maharashtra']
      : cities[i === 1 ? 0 : route[0]];
    const code =
      i < 2 || i === 12 || i === 14
        ? 'MH-SYN-A'
        : i === 3 || i === 13
          ? 'MH-SYN-B'
          : 'PS-SYN-' + i;
    const stationName =
      code === 'MH-SYN-A'
        ? 'Andheri East Demo PS'
        : code === 'MH-SYN-B'
          ? 'Harbour Cyber Demo PS'
          : district + ' Central Demo PS';
    const homeJurisdiction: Jurisdiction = {
      state,
      district,
      zone: i < 4 || i >= 11 ? 'West' : i === 4 || i === 9 || i === 10 ? 'North' : 'South',
      subDivision: i === 3 || i === 13 ? 'Harbour' : 'Central',
      policeStationCode: code,
      policeStationName: stationName,
      scopeLevel: 'Station',
    };
    const id = 'HS-SYN-' + String(i + 1).padStart(4, '0');
    const hourOffsets =
      i >= 12 ? [360, 290, 245, 240, 210, 195] : [310, 174, 88, 84, 33, 1];
    const history: SightingPoint[] = route
      .map((n, k) => {
        const [city, st, lat, lng] = cities[n];
        const source = sources[(i + k) % sources.length];
        return {
          id: id + '-' + k,
          city,
          district: city,
          state: st,
          policeStationCode: code,
          lat: +(lat + (i % 12) * 0.005 + k * 0.001).toFixed(5),
          lng: +(lng + (i % 12) * 0.003).toFixed(5),
          timestamp: iso(hourOffsets[k] + (i % 12) * 2),
          activity: p.activities[k],
          vehiclePlate: k % 2 === 0 ? p.plates[0] : undefined,
          source,
          confidence: Math.max(68, 94 - k * 3 - (i % 4)),
          loggedByBadge: 'SYN-104',
          legalRefNumber: sensitive(source)
            ? `AUTH-${code}/2026/${String(10 + i * 3 + k).padStart(3, '0')}`
            : undefined,
        };
      })
      .reverse();

    const firGroup = i < 12 ? Math.floor(i / 2) + 1 : i === 12 ? 7 : i === 13 ? 7 : 8;
    return {
      id,
      alias: p.alias,
      fullName: p.fullName,
      fatherOrSpouseName: p.father,
      classification: classifications[i % classifications.length],
      category:
        i === 13
          ? 'Cyber Crime'
          : i === 14
            ? 'Smuggling / NDPS'
            : categories[i % categories.length],
      gangOrSyndicate: p.gang,
      threatLevel: threats[[3, 2, 1, 0, 3, 2, 1, 3, 2, 0, 1, 2, 2, 1, 3][i]],
      status: statuses[[0, 3, 2, 1, 0, 4, 2, 0, 1, 2, 3, 0, 1, 0, 0][i]],
      warrantStatus: warrants[[2, 0, 0, 1, 4, 3, 0, 2, 0, 0, 1, 2, 2, 1, 2][i]],
      legalSections: [p.legal],
      linkedFirNumbers: ['SYN/2026/' + String(firGroup).padStart(3, '0')],
      homeJurisdiction,
      isSealed: i === 3 || i === 9,
      identification: {
        marks: p.marks,
        languages: p.langs,
        knownVehicles: p.plates,
        maskedGovtId: 'XXXX-XXXX-' + String(4010 + i * 7).slice(-4),
        modusOperandi: p.mo,
      },
      knownAssociates: [],
      tags: p.tags,
      history,
      lastSeen: history[0].timestamp,
    };
  });

  const linkPairs: [number, number, string, 'CONFIRMED' | 'PROBABLE' | 'SUSPECTED', string][] = [
    [0, 2, 'Arms / Logistics Courier', 'CONFIRMED', 'Shared NH-48 toll vehicle relay noted twice'],
    [0, 12, 'Lieutenant / Deputy', 'CONFIRMED', 'Co-accused in suburban transit theft'],
    [1, 13, 'Cyber / Mule Account Operator', 'PROBABLE', 'Shared UPI mule settlement cluster'],
    [2, 4, 'Financier / Hawala', 'PROBABLE', 'Indirect settlement via shell firm account'],
    [4, 6, 'Safehouse Host / Fixer', 'SUSPECTED', 'One overlapping cell ping near terminal'],
    [1, 5, 'Financier / Hawala', 'PROBABLE', 'Cross-corridor fund remittance trace'],
    [5, 7, 'Arms / Logistics Courier', 'CONFIRMED', 'Matched rail consignment dispatch memo'],
    [7, 10, 'Lieutenant / Deputy', 'PROBABLE', 'Inter-state truck driver handoff logged'],
    [8, 11, 'Safehouse Host / Fixer', 'SUSPECTED', 'Repeated lodge Form-C reference'],
    [0, 8, 'Kingpin / Handler', 'PROBABLE', 'Linked voice reference in synthetic brief'],
    [12, 14, 'Associate / Operative', 'CONFIRMED', 'Joint sighting near Thane Creek corridor'],
  ];
  for (const [a, b, role, classification, notes] of linkPairs) {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      subjects[x].knownAssociates.push({
        alias: subjects[y].alias,
        associateId: subjects[y].id,
        isExternal: false,
        role,
        classification,
        notes,
        addedAt: iso(48 + x * 4),
        addedBy: 'SYN-103',
        bidirectional: true,
      });
    }
  }

  const officers: OfficerUser[] = roles.map((role, i) => ({
    id: 'O' + i,
    pisNumber: 'SYN-' + (101 + i),
    name: [
      'Ira Deshpande',
      'Anvi Kulkarni',
      'Manu Shinde',
      'Veer More',
      'Nia Sawant',
      'Rai Menon',
    ][i],
    rank: ['Admin', 'DCP', 'SHO', 'SI', 'HC', 'Auditor'][i],
    unit: [
      'State IT Cell',
      'Mumbai Crime Branch',
      'Andheri East PS',
      'Investigation Unit',
      'Beat 01 Squad',
      'Audit & Oversight',
    ][i],
    role,
    jurisdiction: {
      ...subjects[0].homeJurisdiction,
      scopeLevel: (['National', 'District', 'Station', 'Station', 'Station', 'State'] as const)[i],
    },
    active: true,
    revision: 0,
    assigned: subjects.slice(0, i === 4 ? 1 : 2).map((c) => c.id),
    clearanceLevel:
      i === 0 ? 'TOP_SECRET' : i < 3 ? 'SECRET' : i === 4 ? 'RESTRICTED' : 'CONFIDENTIAL',
  }));

  const firSummaries = [
    'Inter-state stolen freight relay along NH-48 corridor',
    'Coordinated cargo cloning and Harbour hawala remittance trail',
    'OTP phishing & multi-state mule ATM cash-out syndicate',
    'Contraband courier movement along Malabar coastal highway',
    'Forged commercial consignment invoices across rail freight yards',
    'Cross-border truck relay and highway extortion enquiry',
    'Mumbai–Thane suburban theft & online task-scam joint dossier',
    'Harbour scrap yard weighbridge forgery enquiry',
  ];
  const courts = [
    'Sessions Court, Mumbai (Demo)',
    'Special PMLA Court, Mumbai (Demo)',
    'Chief Metropolitan Magistrate, Delhi (Demo)',
    'NDPS Special Court, Bengaluru (Demo)',
    'ACJM Court, Kolkata (Demo)',
    'Sessions Court, Jaipur (Demo)',
    'JMFC Court, Thane (Demo)',
    'Metropolitan Court, Sewri (Demo)',
  ];
  const cases: CaseFir[] = Array.from({ length: 8 }, (_, i) => {
    const accused =
      i < 6
        ? [subjects[i * 2].id, subjects[i * 2 + 1].id]
        : i === 6
          ? [subjects[12].id, subjects[13].id]
          : [subjects[14].id];
    const lead = subjects.find((s) => s.id === accused[0])!;
    return {
      firNumber: 'SYN/2026/' + String(i + 1).padStart(3, '0'),
      policeStation: lead.homeJurisdiction.policeStationCode!,
      state: lead.homeJurisdiction.state,
      district: lead.homeJurisdiction.district!,
      registeredDate: iso(620 + i * 24).slice(0, 10),
      sections: lead.legalSections,
      courtName: courts[i],
      nextHearingDate: iso(-48 - i * 36).slice(0, 10),
      investigatingOfficerId: 'O3',
      accusedIds: accused,
      status: caseStatuses[i % 4],
      summary: firSummaries[i],
    };
  });

  const diary: CaseDiaryEntry[] = subjects.map((c, i) => ({
    entryNumber: 'CD-' + String(i + 1).padStart(2, '0'),
    subjectId: c.id,
    firNumber: c.linkedFirNumbers[0],
    content: [
      `Cross-verified toll plaza ANPR feed at ${c.history[0].city}. Station patrol alerted for discreet observation.`,
      `Reviewed lodge Form-C entry near ${c.history[0].city}. Forwarded requisition to Cyber Cell for IPDR corroboration.`,
      `Matched vehicle plate ${c.identification.knownVehicles[0] ?? 'N/A'} with regional checkpoint log.`,
    ][i % 3],
    authorBadge: officers[3].pisNumber,
    authorName: officers[3].name,
    authorRank: 'SI',
    isConfidential: i % 3 === 1,
    tags: [i % 2 === 0 ? 'Verification' : 'Intel'],
    createdAt: iso(i * 2 + 1),
  }));

  const evidenceSpecs: [string, Evidence['fileType'], string, string][] = [
    ['anpr_capture_nh48.txt', 'IMAGE', 'ANPR plate capture metadata near highway toll', 'M-104'],
    ['cdr_summary_auth.txt', 'CDR_LOG', 'Authorized CDR cell-tower correlation excerpt', 'C-208'],
    ['cctv_depot_still.txt', 'VIDEO', 'CCTV freight depot entry clip reference', 'V-012'],
    ['bank_mule_trail.txt', 'DOCUMENT', 'UPI mule ledger summary (synthetic training)', 'F-311'],
    ['voice_note_hash.txt', 'AUDIO', 'Intercepted voice briefing digest (synthetic)', 'A-044'],
    ['forensic_hash_rpt.txt', 'FORENSIC', 'Digital device triage metadata report', 'D-019'],
    ['lodge_form_c_copy.txt', 'DOCUMENT', 'Scanned Form-C lodge register reference', 'M-109'],
    ['harbour_gate_log.txt', 'DOCUMENT', 'Dockyard weighbridge entry discrepancy log', 'H-052'],
    ['task_scam_ips.txt', 'CDR_LOG', 'IPDR session timestamps for mule portal', 'C-215'],
  ];
  const evidence: Evidence[] = evidenceSpecs.map(([fileName, fileType, description, locker], i) => {
    const c = subjects[i < 7 ? i : i + 5];
    return {
      id: 'E-' + i,
      subjectId: c.id,
      firNumber: c.linkedFirNumbers[0],
      fileName,
      fileType,
      fileSize: 3,
      mimeType: 'text/plain',
      sha256Hash: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
      seizureMemoNo: 'SM-SYN-' + String(100 + i),
      malkhanaLockerId: locker,
      bsaSection63CertAttached: i % 2 === 0,
      custodyChain: [
        {
          fromOfficer: 'SYN-104',
          toOfficer: 'SYN-103',
          timestamp: iso(8 + i * 3),
          purpose: 'Malkhana intake & seal check',
          sealIntact: true,
        },
      ],
      description: `${description} (training file containing abc)`,
      uploadedBy: 'SYN-104',
      uploadedAt: iso(9 + i * 3),
      tags: [fileType === 'CDR_LOG' ? 'Authorized' : 'Verified'],
    };
  });

  const fences: Geofence[] = [
    'Mumbai Port • JNPT',
    'Delhi IGI Airport',
    'Wagah border buffer',
    'Mangaluru coastal watch',
    'Hyderabad bail exclusion',
    'Bandra–Worli Sea Link watch',
  ].map((name, i) => ({
    id: 'Z-' + i,
    name,
    zoneType: zones[[0, 2, 1, 0, 3, 2][i]],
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
      { lat: 19.03, lng: 72.815 },
    ][i],
    radius: i === 5 ? 6000 : 18000,
    color: i === 4 ? '#ef4444' : i === 5 ? '#0284c7' : '#ea8e11',
    assignedSubjectIds: i === 4 ? [subjects[1].id] : [],
    jurisdiction: subjects[[0, 4, 10, 5, 1, 0][i]].homeJurisdiction,
    active: true,
    createdBy: 'SYN-102',
    createdAt: iso(360),
    description:
      i === 5
        ? 'High-visibility coastal arterial watch corridor (synthetic)'
        : i === 4
          ? 'Court-ordered bail exclusion perimeter for IRON FOX (synthetic)'
          : 'Synthetic exercise perimeter',
  }));

  const alerts: Alert[] = subjects
    .slice(0, 15)
    .filter((_, i) => i !== 3 && i !== 9)
    .map((c, i) => ({
      id: 'A-' + i,
      subjectId: c.id,
      subjectAlias: c.alias,
      type:
        c.id === 'HS-SYN-0002'
          ? 'BAIL_VIOLATION'
          : i % 4 === 0
            ? 'ANPR_MATCH'
            : i % 5 === 0
              ? 'ASSOCIATE_CONTACT'
              : 'SIGHTING',
      severity:
        c.id === 'HS-SYN-0002'
          ? 'CRITICAL'
          : c.threatLevel === 'CRITICAL'
            ? 'WARNING'
            : i % 3 === 0
              ? 'WARNING'
              : 'INFO',
      message:
        c.id === 'HS-SYN-0002'
          ? 'Hyderabad bail exclusion • entry detected'
          : `${c.history[0].source} • ${c.history[0].city}`,
      jurisdiction: c.homeJurisdiction,
      timestamp: iso(i * 1.5 + 0.5),
      read: i > 7,
    }));

  const requests: ApprovalRequest[] = subjects.slice(0, 3).map((c, i) => ({
    id: 'R-' + i,
    subjectId: c.id,
    requestType: (['ISSUE_LOC', 'STATUS_OVERRIDE', 'DELETE_EVIDENCE'] as const)[i],
    value: [warrants[4], statuses[1], evidence[2].id][i],
    requestedBy: i === 2 ? 'SYN-101' : 'SYN-104',
    approverRole: (['sp_cp_dcp', 'sho_pi', 'sp_cp_dcp'] as const)[i],
    status: 'PENDING',
    justification: [
      'Propose travel Lookout Circular following repeated highway crossings',
      'Elevate monitoring status following station checkpoint verification',
      'Remove duplicate training exhibit after intake audit',
    ][i],
    createdAt: iso(i + 5),
    jurisdiction: c.homeJurisdiction,
  }));

  const audit: AuditEntry[] = [];
  for (let i = 18; i > 0; i--)
    append(
      audit,
      officers[i % 6],
      i % 3 === 0 ? 'DOSSIER_VIEW' : i % 2 ? 'LOGIN' : 'LOGOUT',
      i % 3 === 0 ? 'Reviewed training dossier HS-SYN-0001' : 'Training session',
      undefined,
      iso(i * 16),
    );
  return { subjects, officers, cases, diary, evidence, fences, alerts, requests, audit };
}
