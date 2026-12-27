import { AuditEntry, OfficerUser } from './models';
function checksum(entry: Omit<AuditEntry, 'entryHash'>) {
  let result = 2166136261;
  for (const c of JSON.stringify(entry)) result = Math.imul(result ^ c.charCodeAt(0), 16777619);
  return (result >>> 0).toString(16).padStart(8, '0');
}
export function append(
  list: AuditEntry[],
  u: OfficerUser,
  action: AuditEntry['action'],
  details: string,
  reason?: string,
  timestamp = new Date().toISOString(),
) {
  const j = u.jurisdiction;
  const row = {
    prevHash: list.at(-1)?.entryHash ?? 'GENESIS',
    userId: u.id,
    pisNumber: u.pisNumber,
    username: u.name,
    role: u.role,
    state: j.state,
    district: j.district,
    stationCode: j.policeStationCode ?? j.scopeLevel,
    action,
    details,
    reason,
    ipAddress: '192.0.2.1',
    timestamp,
  };
  list.push(Object.freeze({ ...row, entryHash: checksum(row) }));
}
export const verified = (list: AuditEntry[]) =>
  list.every(
    ({ entryHash, ...row }, i) =>
      row.prevHash === (list[i - 1]?.entryHash ?? 'GENESIS') && entryHash === checksum(row),
  );
