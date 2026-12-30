import { hours } from './geo.utils';
import { Criminal } from './models';

export const dayMs = 86400000;
const istOffset = 330 * 60000;

export function istMidnight(time: number) {
  return Math.floor((time + istOffset) / dayMs) * dayMs - istOffset;
}

// Histories run newest first. Compare adjacent reports before filtering by day or source.
// A gap describes missing observations, with no inference about the subject's whereabouts.
export function reviewEntries(subjects: Criminal[], start: number, end: number) {
  return subjects
    .flatMap((subject) =>
      subject.history.flatMap((point, i) => {
        const time = Date.parse(point.timestamp);
        if (!(time >= start && time < end)) return [];
        const previous = subject.history[i + 1];
        const gap = previous ? hours(point, previous) : 0;
        return [
          {
            subject,
            point,
            previous,
            time,
            day: istMidnight(time),
            gap,
            longGap: gap >= 48,
            lowConfidence: point.confidence < 80,
          },
        ];
      }),
    )
    .sort((a, b) => b.time - a.time);
}
