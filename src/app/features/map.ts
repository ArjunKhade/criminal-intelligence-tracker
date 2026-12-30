import { TranslatePipe } from '../core/language';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { MatSliderModule } from '@angular/material/slider';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { colors, MapView, overlays } from '../shared/map-view';
import { Icon, Ist, ThemeService } from '../shared/ui';
import { Records } from '../shared/records';
import { Store } from '../core/store';
import { ExportService } from '../core/export';
import { dwell, stats, intersections, km as distance } from '../core/geo.utils';
import { Criminal } from '../core/models';
import { Dialogs, multi, num } from '../shared/dialog';
import { subjectsOptions } from '../core/subjects';
@Component({
  imports: [TranslatePipe, Ist],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section style="padding:22px;overflow:auto">
    <div class="between">
      <h2>{{ 'Intersections ·' | tr }} {{ rows.length }}</h2>
      <button (click)="ref.close()">{{ 'Close' | tr }}</button>
    </div>
    @for (r of rows; track $index) {
      <div class="item stack">
        <strong
          >{{ r.a.alias }} × {{ r.b.alias }} · {{ r.distance.toFixed(2) }} {{ 'km ·' | tr }}
          {{ r.delta.toFixed(1) }} {{ 'h' | tr }}</strong
        >
        @for (p of [r.p, r.q]; track p.id) {
          <div>
            {{ p.city | tr }} · {{ p.activity | tr }}<br /><small
              >{{ p.timestamp | ist }} · {{ p.lat }}, {{ p.lng }}</small
            >
          </div>
        }
        <button (click)="ref.close($index)">{{ 'Locate meeting' | tr }}</button>
      </div>
    } @empty {
      <p class="empty">{{ 'No intersections within the selected limits.' | tr }}</p>
    }
  </section>`,
})
class Meetings {
  rows = inject<ReturnType<typeof intersections>>(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<Meetings, number>);
}
@Component({
  imports: [
    TranslatePipe,
    MatSliderModule,
    MatMenuModule,
    ReactiveFormsModule,
    RouterLink,
    Icon,
    Ist,
    MapView,
    Records,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './map.html',
  host: { '(window:keydown)': 'shortcut($event)' },
  styles: `
    .layout {
      display: grid;
      grid-template-columns: minmax(260px, 30%) minmax(0, 1fr);
      gap: 14px;
    }
    .side {
      max-height: calc(100dvh - 165px);
      overflow: auto;
      padding: 14px;
      grid-template-columns: minmax(0, 1fr);
      grid-auto-rows: max-content;
      scrollbar-width: thin;
    }
    .side select {
      font-weight: 650;
    }
    .profile-meta a {
      font-size: 13px;
    }
    .profile-head .pill {
      font-size: 10px;
      padding: 4px 6px;
    }
    .profile-head {
      flex-wrap: nowrap;
      gap: 9px;
    }
    .profile-meta {
      min-width: 0;
    }
    .profile-meta a,
    .profile-meta small {
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .profile-chips {
      gap: 6px;
    }
    .main {
      padding: 12px;
      align-self: start;
    }
    map-view {
      height: clamp(380px, 53vh, 920px);
    }
    .full {
      position: fixed;
      inset: 0;
      z-index: 10;
      display: flex;
      flex-direction: column;
      overflow: auto;
    }
    .full map-view {
      flex: 1;
    }
    .timeline button {
      white-space: normal;
      width: 100%;
      display: grid;
      text-align: left;
      grid-template-columns: minmax(0, 1fr);
      border: 0;
      border-bottom: 1px solid var(--line);
      gap: 4px;
    }
    .timeline button small {
      font-size: 12px;
    }
    .timeline .city {
      color: var(--ink);
      display: flex;
      align-items: center;
      gap: 8px;
      justify-content: space-between;
    }
    .timeline .city b {
      background: var(--tint);
      color: var(--blue);
      min-width: 22px;
      padding: 3px;
      border-radius: 50%;
      text-align: center;
      font-size: 11px;
    }
    .timeline .city small {
      margin-left: auto;
      color: var(--green);
    }
    .timeline .city .low {
      color: var(--amber);
    }
    .tabs {
      display: flex;
      gap: 3px;
      flex-wrap: wrap;
      padding: 3px;
      background: var(--app);
      border-radius: 8px;
    }
    .tabs button {
      flex: 1;
      border: none;
      font-size: 12px;
      min-height: 32px;
      padding: 6px 5px;
      background: transparent;
      color: var(--muted);
    }
    .tabs button:is(.active, :hover) {
      background: var(--surface);
      color: var(--blue);
      box-shadow: 0 1px 4px #0d284219;
    }
    .legend button {
      font-size: 11px;
      min-height: 28px;
      padding: 4px 8px;
    }
    .off {
      text-decoration: line-through;
      opacity: 0.65;
    }
    .legend b {
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }
    .options {
      padding: 15px;
    }
    .options label {
      padding: 5px;
    }
    .metrics {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      font-size: 13px;
    }
    .metrics span {
      background: var(--app);
      padding: 8px;
      border-radius: 6px;
    }
    .range input {
      font-size: 11px;
      padding: 4px;
      width: 48%;
      flex: 1;
    }
    .controls select,
    .play select {
      width: auto;
      padding: 5px;
    }
    .timeline button.current {
      background: var(--tint);
      box-shadow: inset 3px 0 var(--blue);
    }
    .reading {
      padding: 10px 12px;
      background: var(--app);
      border-radius: 9px;
      font-size: 12px;
      gap: 4px;
    }
    .reading small {
      display: block;
    }
    .reading .mono {
      color: var(--blue);
      font-size: 12px;
    }
    .play {
      gap: 3px;
    }
    .play mat-slider {
      flex: 1;
    }
    @media (max-width: 540px) {
      .play {
        justify-content: space-between;
        gap: 2px;
      }
      .play mat-slider {
        order: -1;
        flex: 1 0 calc(100% - 48px);
        margin: 0 24px;
      }
      .play button {
        width: 40px;
        height: 40px;
      }
      .play select {
        max-width: 68px;
      }
    }
    .mobile {
      display: none;
    }
    @media (max-width: 1100px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
      .side {
        max-height: none;
      }
      .side:not(.expanded) {
        display: none;
      }
      .mobile {
        display: inline-flex;
      }
      .main {
        padding: 8px;
      }
      .controls {
        gap: 3px;
      }
      .controls button {
        font-size: 12px;
        padding: 6px;
      }
      .full {
        z-index: 20;
      }
      map-view {
        height: 53vh;
      }
    }
  `,
})
export class TacticalMap {
  targetIds = input<string>();
  pointId = input<string>();
  s = inject(Store);
  router = inject(Router);
  forms = inject(Dialogs);
  dialog = inject(MatDialog);
  exports = inject(ExportService);
  theme = inject(ThemeService);
  map = viewChild(MapView);
  hidden = signal<string[]>([]);
  focus = signal('');
  tab = signal('Timeline');
  layers = signal(['Route', 'Waypoints', 'Arrows', 'Geofences', 'Intersections']);
  options = overlays;
  colors = colors;
  expanded = signal(false);
  full = signal(false);
  base = signal(this.theme.dark() ? 'Dark' : 'Street');
  days = signal(0);
  km = signal(15);
  hours = signal(8);
  private since = inject(ActivatedRoute).snapshot.queryParamMap.get('since') ?? '';
  form = inject(FormBuilder).nonNullable.group({
    from: /^\d{4}-\d{2}-\d{2}$/.test(this.since) ? this.since : '',
    to: '',
  });
  dates = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  selected = computed(() => {
    const ids = this.targetIds()?.split(',') ?? [];
    const list = ids.length
      ? [...new Set(ids)].map((id) => this.s.find(id)).filter((x): x is Criminal => !!x)
      : this.s.subjects().slice(0, 1);
    return list.slice(0, this.s.field() ? 1 : 5).map((c) => ({
      ...c,
      history: c.history.filter((p) => {
        const t = Date.parse(p.timestamp),
          d = this.dates();
        return this.days()
          ? t >= Date.now() - this.days() * 86400000
          : (!d.from || t >= Date.parse(d.from + 'T00:00:00+05:30')) &&
              (!d.to || t < Date.parse(d.to + 'T00:00:00+05:30') + 86400000);
      }),
    }));
  });
  visible = computed(() => this.selected().filter((c) => !this.hidden().includes(c.id)));
  palette = computed(() => this.visible().map((c) => colors[this.selected().indexOf(c)]));
  active = computed(() => this.visible().find((c) => c.id === this.focus()) ?? this.visible()[0]);
  metrics = computed(() => stats(this.active()?.history ?? []));
  route = computed(() => this.active()?.history.slice().reverse() ?? []);
  matches = computed(() => intersections(this.visible(), this.km(), this.hours()));
  dwell = dwell;
  // Replay gives each segment equal time. A progress of 2.5 is halfway from index 2 to 3.
  progress = signal(0);
  playing = signal(false);
  speed = signal(1);
  frame = 0;
  following = signal(false);
  index = computed(() => Math.floor(this.progress()));
  travelled = computed(() => {
    const route = this.route(),
      n = this.index();
    const finished = route
      .slice(0, n + 1)
      .reduce((total, p, i) => (i ? total + distance(p, route[i - 1]) : 0), 0);
    return Math.round(
      finished + (route[n + 1] ? distance(route[n], route[n + 1]) * (this.progress() % 1) : 0),
    );
  });
  jump(index: number, zoom = false) {
    this.pause();
    this.seek(index);
    if (zoom) this.map()?.focus(this.route()[index]);
  }
  follow() {
    this.following.update((x) => !x);
    if (this.following()) this.seek(this.progress());
    else this.map()?.fit();
  }
  point = computed(() => this.route()[Math.floor(this.progress())] ?? this.route()[0]);
  constructor() {
    effect((cleanup) => {
      const route = this.route();
      const id = this.pointId();
      this.stop();
      if (!id || !this.map()?.ready()) return;
      const index = route.findIndex((p) => p.id === id);
      if (index < 0) return;
      // Wait for Leaflet to fit its layers before focusing the requested observation.
      const frame = requestAnimationFrame(() => this.jump(index, true));
      cleanup(() => cancelAnimationFrame(frame));
    });
  }
  preset(n: number) {
    this.days.set(n);
    this.form.reset();
  }
  async choose() {
    const v = await this.forms.ask(
      'Select up to five subjects',
      [
        multi(
          'ids',
          'Subjects',
          subjectsOptions(this.s.subjects()),
          this.selected().map((c) => c.id),
          false,
        ),
      ],
      'Show routes',
    );
    if (!v) return;
    if (v.list('ids').length > 5) {
      this.s.notify('Select up to five subjects');
      return;
    }
    this.hidden.set([]);
    this.focus.set('');
    this.router.navigate(['/map'], { queryParams: { targetIds: v.list('ids').join(',') } });
  }
  toggle(id: string) {
    this.hidden.update((ids) =>
      ids.includes(id)
        ? ids.filter((x) => x !== id)
        : this.visible().length > 1
          ? [...ids, id]
          : ids,
    );
  }
  layer(l: string) {
    this.layers.update((a) => (a.includes(l) ? a.filter((x) => x !== l) : [...a, l]));
  }
  async configure() {
    const v = await this.forms.ask('Intersection limits', [
      num('km', 'Distance (km)', this.km(), 0, 500),
      num('h', 'Window (hours)', this.hours(), 0, 168),
    ]);
    if (v) {
      this.km.set(v.number('km'));
      this.hours.set(v.number('h'));
    }
  }
  inspect() {
    const data = this.matches();
    this.dialog
      .open<Meetings, typeof data, number>(Meetings, {
        data,
        width: '570px',
        maxWidth: '95vw',
        maxHeight: '86dvh',
      })
      .afterClosed()
      .subscribe((i) => {
        if (i != null) this.map()?.focus(data[i].p);
      });
  }
  seek(x: number) {
    const h = this.route(),
      a = h[Math.floor(x)],
      b = h[Math.ceil(x)],
      k = x % 1;
    if (!a || !b) return;
    this.progress.set(x);
    const p = { lat: a.lat + k * (b.lat - a.lat), lng: a.lng + k * (b.lng - a.lng) };
    this.map()?.move(p, h.slice(0, Math.floor(x) + 1), this.following());
  }
  play() {
    if (this.playing()) {
      this.pause();
      return;
    }
    const end = this.route().length - 1;
    if (end < 1) return;
    if (this.progress() >= end) this.seek(0);
    this.playing.set(true);
    let prev = performance.now();
    const tick = (t: number) => {
      const x = Math.min(end, this.progress() + (this.speed() * (t - prev)) / 2400);
      prev = t;
      this.seek(x);
      if (x >= end) this.pause();
      else this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
  pause() {
    cancelAnimationFrame(this.frame);
    this.playing.set(false);
  }
  stop() {
    this.pause();
    this.progress.set(0);
    this.following.set(false);
    this.map()?.move();
  }
  shortcut(e: KeyboardEvent) {
    if (
      (e.target as HTMLElement).matches('input,select,textarea,button') ||
      document.querySelector('mat-dialog-container')
    )
      return;
    if (e.code === 'Space') {
      e.preventDefault();
      this.play();
    }
    if (e.key.toLowerCase() === 'f') this.full.update((x) => !x);
    if (e.key === 'Escape') this.full.set(false);
  }
  ngOnDestroy() {
    this.pause();
  }
}
