import { translateHindi } from './hindi';
import {
  categories,
  caseStatuses,
  classifications,
  roles,
  sources,
  statuses,
  threats,
  warrants,
  zones,
} from './models';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { seed } from './seed';
import { dayMs, istMidnight, reviewEntries } from './sightings';
import { km, inside, breach, dwell, estimate, stats, intersections } from './geo.utils';
import { can, visible, covers, mask, sensitive, mayCheck } from './policy';
import { verified } from './audit';
import { TimeAgo, Ist } from '../shared/ui';
import { csv, geojson } from './export';
const d = seed(),
  [admin, sp, sho, io, beat, auditor] = d.officers;
const [a, b] = d.subjects;
describe('Geometry', () => {
  it('uses spherical distance', () => {
    expect(km({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.195, 2);
    expect(km(a.history[0], a.history[0])).toBe(0);
  });
  it('detects the 4-hour stop', () => {
    expect(dwell(a.history[2], a.history[3])).toBeCloseTo(4);
    expect(dwell(a.history[0], a.history[1])).toBe(0);
  });
  it('measures the route and projects a point', () => {
    expect(stats(a.history).cities).toBe(5);
    expect(stats([]).distance).toBe(0);
    expect(km(a.history[0], estimate(a.history))).toBeCloseTo(4 * stats(a.history).speed, 2);
  });
  it('requires both temporal and spatial proximity', () => {
    expect(intersections([a, b]).length).toBeGreaterThanOrEqual(2);
    expect(intersections(d.subjects.slice(5, 7)).some((x) => x.p.city === 'Bengaluru')).toBe(true);
    expect(intersections([a, b], 0)).toEqual([]);
    expect(intersections([a, b], 15, 1)).toEqual([]);
  });
  it('tests polygon membership', () => {
    expect(inside({ lat: 12.91, lng: 74.85 }, d.fences[3])).toBe(true);
    expect(inside(a.history[0], d.fences[3])).toBe(false);
  });
  it('checks subject-specific and armed conditions', () => {
    const g = d.fences[4];
    expect(breach(b.history[0], g, b.id)).toBe(true);
    expect(breach(b.history[0], g, a.id)).toBe(false);
    expect(breach(b.history[0], { ...g, active: false }, b.id)).toBe(false);
  });
});
describe('Sighting review', () => {
  const start = Date.parse('2026-06-02T18:30:00Z');
  const point = (id: string, delta: number, confidence = 80) => ({
    ...a.history[0],
    id,
    timestamp: new Date(start + delta).toISOString(),
    confidence,
  });
  it('uses half-open Indian calendar days, including at midnight', () => {
    expect(istMidnight(start - 1)).toBe(start - dayMs);
    expect(istMidnight(start)).toBe(start);
    const history = [point('next', dayMs), point('now', 0), point('past', -1)];
    const rows = reviewEntries([{ ...a, history }], start, start + dayMs);
    expect(rows.map((r) => r.point.id)).toEqual(['now']);
    expect(rows[0].day).toBe(start);
    expect(rows[0].longGap).toBe(false);
    expect(rows[0].lowConfidence).toBe(false);
  });
  it('compares adjacent reports for one subject even across the window boundary', () => {
    const history = [point('new', 0, 79), point('older', -2 * dayMs)];
    const rows = reviewEntries(
      [
        { ...a, history },
        { ...b, history: [point('other', 1)] },
      ],
      start,
      start + dayMs,
    );
    expect(rows.map((r) => r.point.id)).toEqual(['other', 'new']);
    expect(rows[0].previous).toBeUndefined();
    expect(rows[0].longGap).toBe(false);
    expect(rows[1]).toMatchObject({
      gap: 48,
      longGap: true,
      lowConfidence: true,
      previous: history[1],
    });
    expect(reviewEntries([], start, start + dayMs)).toEqual([]);
  });
});

describe('Access policy', () => {
  it('restricts state, district and station scopes', () => {
    expect(
      [admin, sp, sho, io, beat, auditor].map(
        (o) => d.subjects.filter((c) => visible(o, c)).length,
      ),
    ).toEqual([15, 6, 4, 4, 1, 2]);
  });
  it('requires station attributes', () => {
    expect(covers({ ...sho.jurisdiction, policeStationCode: undefined }, a.homeJurisdiction)).toBe(
      false,
    );
  });
  it('limits exports, edits and sightings', () => {
    expect(can(beat, 'pdf')).toBe(false);
    expect(can(admin, 'sight')).toBe(false);
    expect(can(auditor, 'edit')).toBe(false);
    expect(can(io, 'diary')).toBe(true);
    expect(can({ ...sp, active: false }, 'sight')).toBe(false);
  });
  it('forbids self-approval', () => {
    const r = d.requests[1];
    expect(mayCheck(sho, r)).toBe(true);
    expect(mayCheck(sho, { ...r, requestedBy: sho.pisNumber })).toBe(false);
    expect(mayCheck(admin, d.requests[2])).toBe(false);
  });
  it('identifies sensitive sources and masks input', () => {
    expect(sensitive('Bank / UPI Trail')).toBe(true);
    expect(sensitive('ANPR')).toBe(false);
    expect(mask('0'.repeat(12))).toBe('[MASKED]');
  });
  it('detects rewritten log entries', () => {
    expect(verified(d.audit)).toBe(true);
    expect(verified([{ ...d.audit[0], details: 'changed' }, ...d.audit.slice(1)])).toBe(false);
  });
});
describe('Formatting and exports', () => {
  it('uses IST and relative durations', () => {
    expect(
      TestBed.runInInjectionContext(() => new TimeAgo()).transform(
        new Date(Date.now() - 600000).toISOString(),
      ),
    ).toBe('10m ago');
    expect(
      TestBed.runInInjectionContext(() => new Ist()).transform('2026-01-01T00:00:00Z'),
    ).toContain('5:30');
  });
  it('escapes quotes and formula cells', () => {
    expect(csv([['a"b', '=1']])).toBe('\ufeff"a""b","\'=1"');
  });
  it('exports longitude first and skips degenerate lines', () => {
    const p = a.history[0],
      fc = geojson({ ...a, history: [p] }, 'training');
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0].geometry.coordinates).toEqual([p.lng, p.lat]);
  });
});

describe('Hindi translations', () => {
  it('covers the labels used as filter values, roles and dialog options', () => {
    const options = [
      ...categories,
      ...caseStatuses,
      ...classifications,
      ...roles,
      ...sources,
      ...statuses,
      ...threats,
      ...warrants,
      ...zones,
    ];
    for (const option of options) expect(translateHindi(option), option).toMatch(/[\u0900-\u097f]/);
  });
  it('localizes dynamic labels while preserving identifiers and unknown text', () => {
    expect(translateHindi('Sightings · 14 days')).toBe('लोकेशन · 14 दिन');
    expect(translateHindi('Save BLUE KITE')).toBe('BLUE KITE सहेजें');
    expect(translateHindi('ANPR • Mumbai')).toBe('एएनपीआर • मुंबई');
    expect(translateHindi('HS-SYN-0001')).toBe('HS-SYN-0001');
    expect(translateHindi('A custom field note')).toBe('A custom field note');
  });
});
