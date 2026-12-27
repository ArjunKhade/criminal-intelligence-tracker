export const fileTypes = ['IMAGE', 'VIDEO', 'DOCUMENT', 'AUDIO', 'CDR_LOG', 'FORENSIC'] as const;
export interface Evidence {
  id: string;
  subjectId: string;
  firNumber?: string;
  fileName: string;
  fileType: (typeof fileTypes)[number];
  fileSize: number;
  mimeType: string;
  sha256Hash: string;
  seizureMemoNo: string;
  malkhanaLockerId?: string;
  bsaSection63CertAttached: boolean;
  custodyChain: {
    fromOfficer: string;
    toOfficer: string;
    timestamp: string;
    purpose: string;
    sealIntact: boolean;
  }[];
  description: string;
  uploadedBy: string;
  uploadedAt: string;
  tags: string[];
}
