import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { timer } from 'rxjs';
import { Language, TranslatePipe } from '../core/language';
import { sources } from '../core/models';
import { Store } from '../core/store';
import { Saved } from '../core/saved';
import { dayMs, istMidnight, reviewEntries } from '../core/sightings';
import { Icon, Ist } from '../shared/ui';

type Filter = 'all' | 'gap' | 'confidence' | 'flagged';
interface Selection {
  subject: string;
  day?: number;
}

@Component({
  imports: [Icon, TranslatePipe, Ist, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sightings.html',
  styleUrl: './sightings.scss',
})
export class Sightings {
  private language = inject(Language);
  private store = inject(Store);
  private saved = inject(Saved);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private params = this.route.snapshot.queryParamMap;
  private tick = toSignal(timer(60000, 60000), { initialValue: 0 });
  private today = computed(() => {
    this.tick();
    return istMidnight(Date.now());
  });
  private flagKey = 'netra.sightings.v1.' + this.store.user().id;
  private flags = signal(new Set<string>(JSON.parse(localStorage.getItem(this.flagKey) ?? '[]')));
  savedOnly = signal(this.params.get('saved') === 'yes');
  subjects = computed(() => (this.savedOnly() ? this.saved.list() : this.store.subjects()));
  days = signal([1, 7, 14, 30].find((n) => n === Number(this.params.get('days'))) ?? 14);
  offset = signal(Math.max(0, Math.min(36500, parseInt(this.params.get('offset') ?? '', 10) || 0)));
  readonly sources = sources;
  source = signal<string>(sources.find((s) => s === this.params.get('source')) ?? '');
  limit = signal(10);
  focus = signal<Selection | null>(
    this.params.has('subject')
      ? {
          subject: this.params.get('subject')!,
          day: this.params.has('day') ? Number(this.params.get('day')) : undefined,
        }
      : null,
  );

  private format = computed(
    () =>
      new Intl.DateTimeFormat(this.language.locale(), {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
      }),
  );
  private end = computed(() => this.today() + dayMs * (1 - this.offset()));
  private start = computed(() => this.end() - dayMs * this.days());
  period = computed(() =>
    new Intl.DateTimeFormat(this.language.locale(), {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
    }).formatRange(this.start(), this.end() - 1),
  );
  dates = computed(() =>
    Array.from({ length: this.days() }, (_, i) => {
      const time = this.end() - (i + 1) * dayMs;
      return { time, label: this.format().format(time) };
    }),
  );
  private entries = computed(() => reviewEntries(this.subjects(), this.start(), this.end()));
  private groups = computed(() => {
    const source = this.source();
    const all = source ? this.entries().filter((r) => r.point.source === source) : this.entries();
    return {
      all,
      gap: all.filter((r) => r.longGap),
      confidence: all.filter((r) => r.lowConfidence),
      flagged: all.filter((r) => this.flagged(r.point.id)),
    };
  });
  readonly filters = [
    { key: 'all', name: 'All sightings', icon: 'map-pin', tone: 'var(--blue)' },
    { key: 'gap', name: 'Gaps ≥ 48 h', icon: 'timer', tone: 'var(--amber)' },
    {
      key: 'confidence',
      name: 'Confidence < 80%',
      icon: 'scan',
      tone: 'light-dark(#7146c0,#cbb1ff)',
    },
    { key: 'flagged', name: 'Flagged', icon: 'star', tone: 'var(--green)' },
  ] as const;
  mode = signal<Filter>(this.filters.find((f) => f.key === this.params.get('view'))?.key ?? 'all');
  matches = computed(() => this.groups()[this.mode()]);
  counts = computed(() => {
    const totals = new Map<string, Map<number, number>>();
    for (const entry of this.matches()) {
      const id = entry.subject.id;
      const cells = totals.get(id) ?? new Map<number, number>();
      cells.set(entry.day, (cells.get(entry.day) ?? 0) + 1);
      totals.set(id, cells);
    }
    return this.subjects().map((subject) => ({
      subject,
      active: totals.has(subject.id),
      cells: this.dates().map((d) => ({ ...d, count: totals.get(subject.id)?.get(d.time) ?? 0 })),
    }));
  });
  chosen = computed(() => {
    const focus = this.focus();
    if (!focus) return null;
    const row = this.counts().find((r) => r.subject.id === focus.subject);
    if (!row || !row.cells.some((c) => c.count && (focus.day == null || c.time === focus.day)))
      return null;
    return {
      ...focus,
      label: row.subject.alias + (focus.day == null ? '' : ' · ' + this.format().format(focus.day)),
    };
  });
  results = computed(() => {
    const selected = this.chosen();
    return selected
      ? this.matches().filter(
          (r) =>
            r.subject.id === selected.subject && (selected.day == null || selected.day === r.day),
        )
      : this.matches();
  });

  total(key: Filter) {
    return this.groups()[key].length;
  }
  select(subject?: string, day?: number) {
    const current = this.chosen();
    this.focus.set(
      subject && !(subject === current?.subject && day === current.day) ? { subject, day } : null,
    );
    this.limit.set(10);
    // Restore the same review when the officer goes back from a map or dossier.
    this.router.navigate([], {
      relativeTo: this.route,
      replaceUrl: true,
      queryParams: {
        days: this.days(),
        offset: this.offset() || null,
        saved: this.savedOnly() ? 'yes' : null,
        source: this.source() || null,
        view: this.mode() === 'all' ? null : this.mode(),
        subject: this.chosen()?.subject,
        day: this.chosen()?.day,
      },
    });
  }
  changePeriod(days: number, offset = 0) {
    this.days.set(days);
    this.offset.set(Math.max(0, offset));
    this.select();
  }
  flagged(id: string) {
    return this.flags().has(id);
  }
  toggleFlag(id: string) {
    if (!this.entries().some((r) => r.point.id === id)) return;
    const next = new Set(this.flags());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.flags.set(next);
    localStorage.setItem(this.flagKey, JSON.stringify([...next]));
  }
  more() {
    this.limit.update((n) => n + 10);
  }
}
