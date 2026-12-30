import { Language, TranslatePipe } from '../core/language';
import {
  Component,
  ChangeDetectionStrategy,
  computed,
  inject,
  signal,
  input,
  effect,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { toSignal } from '@angular/core/rxjs-interop';
import { timer } from 'rxjs';
import { Store } from '../core/store';
import { Saved } from '../core/saved';
import { Icon, TimeAgo, ThemeService, Ist } from '../shared/ui';
import { Alerts } from '../shared/alerts';
import { Chart, count } from '../shared/chart';
import { MapView } from '../shared/map-view';
import { SightingPoint, threats } from '../core/models';

@Component({
  selector: 'metric-value',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '{{display()}}',
})
export class MetricValue {
  value = input.required<number>();
  display = signal(0);
  private theme = inject(ThemeService);
  constructor() {
    effect((clean) => {
      const end = this.value();
      if (!this.theme.motion()) {
        this.display.set(end);
        return;
      }
      const start = performance.now();
      let frame = 0;
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / 520));
        this.display.set(Math.round(end * (1 - (1 - t) ** 3)));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
      clean(() => cancelAnimationFrame(frame));
    });
  }
}
interface Detail {
  title: string;
  rows: { id: string; point?: SightingPoint }[];
}
@Component({
  imports: [TranslatePipe, Icon, RouterLink, Ist],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <header class="between">
      <h2>{{ data.title | tr }}</h2>
      <button [attr.aria-label]="'Close details' | tr" class="icon" (click)="ref.close()">
        <i ico="x"></i>
      </button>
    </header>
    <section>
      @for (r of data.rows; track $index) {
        @if (s.find(r.id); as c) {
          <article class="item between">
            <div class="grow">
              <a [routerLink]="['/criminals', c.id]" (click)="ref.close()">{{ c.alias }} ↗</a>
              @if (r.point; as p) {
                <p>{{ p.city | tr }} · {{ p.source | tr }}</p>
                <small>{{ p.timestamp | ist }} {{ 'IST ·' | tr }} {{ p.confidence }}%</small>
              } @else {
                <p>{{ c.category | tr }}</p>
                <small>{{ c.status | tr }}</small>
              }
            </div>
            <span [class]="'pill ' + c.threatLevel">{{ c.threatLevel | tr }}</span>
            <a
              class="btn icon"
              [title]="'Open route' | tr"
              routerLink="/map"
              [queryParams]="{ targetIds: c.id }"
              (click)="ref.close()"
              ><i ico="map"></i
            ></a>
          </article>
        }
      } @empty {
        <p class="empty">{{ 'No matches in this period' | tr }}</p>
      }
    </section>`,
  styles:
    'header{padding:15px 20px;border-bottom:1px solid var(--line)}section{padding:2px 20px 18px;overflow:auto}article:first-child{border-top:0}article{font-size:13px}',
})
export class Details {
  data = inject<Detail>(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<Details>);
  s = inject(Store);
}
const ms = 86400000;
const tones = { LOW: '#0c9986', MEDIUM: '#1871df', HIGH: '#df8424', CRITICAL: '#dc3551' };
type Metric = [string, number, string, string, Record<string, string>, string];
@Component({
  imports: [TranslatePipe, RouterLink, Icon, Alerts, Chart, MapView, MetricValue, TimeAgo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private language = inject(Language);
  private dayFormat = computed(
    () =>
      new Intl.DateTimeFormat(this.language.locale(), {
        day: '2-digit',
        month: 'short',
        timeZone: 'Asia/Kolkata',
      }),
  );
  private day(ts: number | string) {
    return this.dayFormat().format(new Date(ts));
  }
  s = inject(Store);
  saved = inject(Saved);
  dialogs = inject(MatDialog);
  tick = toSignal(timer(60000, 60000), { initialValue: -1 });
  days = signal(14);
  modes = ['Latest', 'Routes', 'Heatmap'];
  mode = signal('Latest');
  pinned = signal(false);
  list = computed(() => (this.pinned() ? this.saved.list() : this.s.subjects()));
  // Use calendar days in IST for the map, event counts and chart selection.
  dates = computed(() => {
    this.tick();
    const now = Date.now();
    return Array.from({ length: this.days() }, (_, i) =>
      this.day(now - (this.days() - 1 - i) * ms),
    );
  });
  window = computed(() => {
    this.tick();
    // Shift by UTC+05:30 before rounding to midnight, then convert the cutoff back to UTC.
    const start = Math.floor((Date.now() + 19800000) / ms) * ms - 19800000 - (this.days() - 1) * ms;
    return this.list()
      .map((c) => ({ ...c, history: c.history.filter((p) => Date.parse(p.timestamp) >= start) }))
      .filter((c) => c.history.length);
  });
  from = computed(() => {
    this.tick();
    return new Date(Date.now() + 19800000 - (this.days() - 1) * ms).toISOString().slice(0, 10);
  });
  palette = computed(() => this.window().map((c) => tones[c.threatLevel]));
  layers = computed(() =>
    this.mode() === 'Latest'
      ? ['Waypoints']
      : this.mode() === 'Heatmap'
        ? ['Heatmap']
        : ['Route', 'Arrows', 'Waypoints'],
  );
  points = computed(() =>
    this.window()
      .flatMap((c) => c.history.map((point) => ({ id: c.id, point })))
      .sort((a, b) => b.point.timestamp.localeCompare(a.point.timestamp)),
  );
  recent = computed(() =>
    this.list()
      .slice()
      .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen)),
  );
  ids = computed(() =>
    this.window()
      .map((c) => c.id)
      .join(','),
  );
  kpis = computed<Metric[]>(() => {
    // Header totals stay posting-wide when the user narrows the charts to saved subjects.
    const r = this.s.roster();
    return [
      ['Tracked subjects', r.length, 'users-round', '/criminals', {}, 'var(--blue)'],
      [
        'Active warrants',
        r.filter((c) => ['NBW Active', 'LOC Issued'].includes(c.warrantStatus)).length,
        'scale',
        '/criminals',
        { active: 'yes' },
        'var(--amber)',
      ],
      [
        'Critical threat',
        r.filter((c) => c.threatLevel === 'CRITICAL').length,
        'shield-alert',
        '/criminals',
        { threat: 'CRITICAL' },
        'var(--red)',
      ],
      [
        'In custody',
        r.filter((c) => c.status.startsWith('Arrested')).length,
        'lock-keyhole',
        '/criminals',
        { status: 'Arrested / In Custody' },
        'var(--green)',
      ],
      this.s.field()
        ? [
            'Bail violations',
            this.s.alerts().filter((a) => a.type === 'BAIL_VIOLATION').length,
            'siren',
            '/geofences',
            {},
            'var(--amber)',
          ]
        : [
            'Pending approvals',
            this.s.pending().length,
            'clipboard-check',
            '/approvals',
            {},
            'light-dark(#7450c9,#c8adff)',
          ],
    ];
  });
  data = computed(() => {
    const c = this.list(),
      points = this.points();
    const daily = count(points, (p) => this.day(p.point.timestamp));
    const categories = count(c, (x) => x.category);
    const risk = Object.fromEntries(
      threats.map((t) => [t, c.filter((x) => x.threatLevel === t).length]),
    );
    const days = Object.fromEntries(this.dates().map((d) => [d, daily[d] || 0]));
    const cities = Object.fromEntries(
      Object.entries(count(points, (x) => x.point.city))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .reverse(),
    );
    return [
      { title: 'Sightings · ' + this.days() + ' days', kind: 'line', values: days },
      { title: 'Top cities · ' + this.days() + ' days', kind: 'horizontal', values: cities },
      { title: 'Crime categories', kind: 'pie', values: categories },
      { title: 'Threat distribution', kind: 'threat', values: risk },
    ];
  });
  details(kind: string, name: string) {
    const events = kind === 'line' || kind === 'horizontal';
    const rows = events
      ? this.points().filter(
          ({ point }) =>
            !name || name === (kind === 'line' ? this.day(point.timestamp) : point.city),
        )
      : this.list()
          .filter((c) => !name || name === (kind === 'pie' ? c.category : c.threatLevel))
          .map((c) => ({ id: c.id }));
    const title = [name || (events ? 'Sightings' : 'Subjects'), rows.length].join(' · ');
    this.dialogs.open<Details, Detail>(Details, {
      data: { title, rows },
      width: '540px',
      maxWidth: '94vw',
      maxHeight: '78dvh',
      ariaLabel: this.language.text(title),
    });
  }
}
