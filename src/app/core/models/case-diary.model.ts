export interface CaseDiaryEntry {
  entryNumber: string;
  subjectId: string;
  firNumber?: string;
  content: string;
  authorBadge: string;
  authorName: string;
  authorRank: string;
  isConfidential: boolean;
  supervisorRemarks?: string;
  tags: string[];
  createdAt: string;
  replacesEntryId?: string;
}
