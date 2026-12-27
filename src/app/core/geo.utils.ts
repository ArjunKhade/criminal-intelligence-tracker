import { Point, Geofence, SightingPoint, Criminal } from './models';
const rad = Math.PI / 180;
export function km(a: Point, b: Point) {
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function inside(p: Point, g: Geofence) {
  if (g.shape === 'circle') return !!g.center && km(p, g.center) * 1000 <= Number(g.radius);
  const points = g.coordinates ?? [];
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i],
      b = points[j];
    if (
      a.lat > p.lat !== b.lat > p.lat &&
      p.lng < ((b.lng - a.lng) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lng
    )
      hit = !hit;
  }
  return hit;
}
export const breach = (p: Point, g: Geofence, id: string) =>
  g.active && (!g.assignedSubjectIds?.length || g.assignedSubjectIds.includes(id)) && inside(p, g);
export const hours = (a: SightingPoint, b: SightingPoint) =>
  Math.abs(Date.parse(a.timestamp) - Date.parse(b.timestamp)) / 36e5;
export const dwell = (p: SightingPoint, b?: SightingPoint) =>
  b && km(p, b) < 2 && hours(p, b) > 2 ? hours(p, b) : 0;
export function stats(h: SightingPoint[]) {
  const distance = h.reduce((n, p, i) => (i ? n + km(h[i - 1], p) : 0), 0),
    span = h.length ? hours(h[0], h[h.length - 1]) : 0;
  return {
    distance: Math.round(distance),
    speed: span ? +(distance / span).toFixed(1) : 0,
    cities: new Set(h.map((p) => p.city)).size,
    days: +(span / 24).toFixed(1),
  };
}
export function estimate(h: SightingPoint[]) {
  const [a, b] = h,
    x = (a.lng - b.lng) * rad,
    y = a.lat * rad,
    z = b.lat * rad;
  const angle = Math.atan2(
    Math.sin(x) * Math.cos(y),
    Math.cos(z) * Math.sin(y) - Math.sin(z) * Math.cos(y) * Math.cos(x),
  );
  const d = (stats(h).speed * 4) / 6371;
  const lat = Math.asin(Math.sin(y) * Math.cos(d) + Math.cos(y) * Math.sin(d) * Math.cos(angle));
  return {
    lat: lat / rad,
    lng:
      a.lng +
      Math.atan2(
        Math.sin(angle) * Math.sin(d) * Math.cos(y),
        Math.cos(d) - Math.sin(y) * Math.sin(lat),
      ) /
        rad,
  };
}
export function intersections(list: Criminal[], radius = 15, window = 8) {
  return list.flatMap((a, i) =>
    list
      .slice(i + 1)
      .flatMap((b) =>
        a.history.flatMap((p) =>
          b.history
            .filter((q) => hours(p, q) <= window && km(p, q) <= radius)
            .map((q) => ({ a, b, p, q, distance: km(p, q), delta: hours(p, q) })),
        ),
      ),
  );
}
