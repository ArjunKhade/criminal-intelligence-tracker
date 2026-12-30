import { Injectable, inject } from '@angular/core';
import { Criminal, AuditEntry } from './models';
import { Store, now } from './store';
import { APP_CONSTANTS } from './policy';
import { stats } from './geo.utils';
function download(name: string, type: string, data: string) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export function csv(rows: unknown[][]) {
  return (
    '\ufeff' +
    rows
      .map((row) =>
        row
          .map((x) => {
            const v = String(x ?? '');
            return (
              '"' +
              (typeof x === 'string' && /^\s*[=+@-]/.test(v) ? "'" : '') +
              v.replaceAll('"', '""') +
              '"'
            );
          })
          .join(','),
      )
      .join('\r\n')
  );
}
export function geojson(c: Criminal, stamp: string) {
  const h = c.history.slice().reverse(),
    coords = h.map((p) => [p.lng, p.lat]);
  const properties = { subject: c.id, stamp };
  return {
    type: 'FeatureCollection',
    features: [
      ...(h.length > 1
        ? [{ type: 'Feature', properties, geometry: { type: 'LineString', coordinates: coords } }]
        : []),
      ...h.map((p, i) => ({
        type: 'Feature',
        properties: {
          ...properties,
          city: p.city,
          timestamp: p.timestamp,
          source: p.source,
          activity: p.activity,
        },
        geometry: { type: 'Point', coordinates: coords[i] },
      })),
    ],
  };
}
@Injectable({ providedIn: 'root' })
export class ExportService {
  s = inject(Store);
  stamp() {
    const u = this.s.user();
    return [u.pisNumber, u.name, u.role, now()].join(' | ');
  }
  audit(rows: AuditEntry[]) {
    if (!this.s.can('audit-log')) return;
    const stamp = this.stamp();
    this.s.log('EXPORT_CSV', 'Audit register');
    download(
      'audit.csv',
      'text/csv',
      csv([
        [
          'Timestamp',
          'Badge',
          'Station',
          'Action',
          'Details',
          'Reason',
          'Previous',
          'Hash',
          'Exported by',
        ],
        ...rows.map((r) => [
          r.timestamp,
          r.pisNumber,
          r.stationCode,
          r.action,
          r.details,
          r.reason,
          r.prevHash,
          r.entryHash,
          stamp,
        ]),
      ]),
    );
  }
  async run(c: Criminal, type: string) {
    if (!this.s.can(type === 'PDF' ? 'pdf' : 'export', c)) return;
    const stamp = this.stamp(),
      head = ['Timestamp (UTC)', 'City', 'Lat', 'Lng', 'Activity', 'Source', 'Confidence'],
      rows = c.history
        .slice()
        .reverse()
        .map((p) => [
          p.timestamp,
          p.city,
          p.lat.toFixed(5),
          p.lng.toFixed(5),
          p.activity,
          p.source,
          p.confidence + '%',
        ]);
    if (type === 'GeoJSON') {
      this.s.log('EXPORT_GEOJSON', c.id);
      download(c.id + '.geojson', 'application/geo+json', JSON.stringify(geojson(c, stamp)));
      return;
    }
    if (type === 'CSV') {
      this.s.log('EXPORT_CSV', c.id);
      download(
        c.id + '.csv',
        'text/csv',
        csv([[...head, 'Exported by'], ...rows.map((r) => [...r, stamp])]),
      );
      return;
    }
    const [{ jsPDF, GState }, { autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    if (!this.s.can('pdf', c)) return;
    const doc = new jsPDF(),
      metrics = stats(c.history);
    doc.setFontSize(18).text(c.alias + ' / ' + c.id, 14, 31);
    autoTable(doc, {
      startY: 37,
      margin: { top: 25, bottom: 20 },
      head: [['Subject', 'Profile']],
      body: [
        ['Name', c.fullName],
        ['Classification', c.classification + ' | ' + c.category],
        ['Status', c.status + ' | ' + c.warrantStatus + ' | ' + c.threatLevel],
        ['FIR', c.linkedFirNumbers.join(', ')],
        ['Legal references', c.legalSections.map((l) => l.code + ' §' + l.section).join(', ')],
        [
          'Travel',
          metrics.distance +
            ' km | ' +
            metrics.speed +
            ' km/h | ' +
            metrics.cities +
            ' cities | ' +
            metrics.days +
            ' days',
        ],
      ],
    });
    autoTable(doc, {
      margin: { top: 25, bottom: 20 },
      head: [head],
      body: rows,
      styles: { fontSize: 8 },
    });
    for (let i = 1; i <= doc.getNumberOfPages(); i++) {
      doc.setPage(i);
      doc
        .setTextColor(23, 53, 91)
        .setFontSize(10)
        .text(APP_CONSTANTS.name, 14, 12)
        .setFontSize(8)
        .text('[IP]  RESTRICTED // LAW ENFORCEMENT SENSITIVE    |    SYNTHETIC ONLY', 14, 17);
      doc
        .setFontSize(8)
        .text(stamp, 14, 286)
        .text(i + ' / ' + doc.getNumberOfPages(), 185, 286);
      doc.saveGraphicsState();
      doc.setGState(new GState({ opacity: 0.16 }));
      doc.setFontSize(14).text(stamp, 28, 210, { angle: 39 });
      doc.restoreGraphicsState();
    }
    this.s.log('EXPORT_PDF', c.id);
    doc.save(c.id + '.pdf');
  }
}
