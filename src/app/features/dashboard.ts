import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { Icon } from '../shared/ui';
import { Alerts } from '../shared/alerts';
import { Chart, count } from '../shared/chart';
import { MapView } from '../shared/map-view';
import { threats } from '../core/models';
@Component({
  imports: [RouterLink, Icon, Alerts, Chart, MapView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="stack">
    <div class="between">
      <div>
        <h1>{{ s.field() ? 'Beat summary' : 'Command center' }}</h1>
        <small
          >{{ s.user().unit }} ·
          {{ s.filter() || s.user().jurisdiction.scopeLevel }} overview</small
        >
      </div>
      <a routerLink="/map" class="btn primary"><i ico="map"></i>Tactical map</a>
    </div>
    <div class="kpis">
      @for (k of kpis(); track k[0]) {
        <a class="panel" [routerLink]="k[3]" [queryParams]="k[4]"
          ><div class="between">
            <small>{{ k[0] }}</small
            ><i [ico]="k[2]" [class.danger]="$index === 2"></i>
          </div>
          <strong [class.CRITICAL]="$index === 2">{{ k[1] }}</strong></a
        >
      }
    </div>
    @if (s.can('check') && s.pending().length) {
      <a class="between strip" routerLink="/approvals"
        ><span>{{ s.pending().length }} requests awaiting review</span><i ico="arrow-right"></i
      ></a>
    }
    <div class="grid">
      <section class="panel">
        <div class="between">
          <h3>Last known locations</h3>
          <a routerLink="/map">Open map ↗</a>
        </div>
        <map-view [list]="s.subjects()" [overview]="true" />
      </section>
      <section class="panel"><alert-list /></section>
      <section class="panel">
        <h3>Crime categories</h3>
        <chart-view kind="pie" [data]="data().categories" />
      </section>
      <section class="panel">
        <h3>Threat distribution</h3>
        <chart-view kind="threat" [data]="data().risk" />
      </section>
      <section class="panel">
        <h3>Sightings · Last 14 days</h3>
        <chart-view kind="line" [data]="data().days" />
      </section>
      <section class="panel">
        <h3>Operational hotspots</h3>
        <chart-view kind="horizontal" [data]="data().cities" />
      </section>
    </div>
  </div>`,
  styles: `
    .kpis {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 12px;
    }
    .kpis a {
      animation: show 0.45s both;
      text-decoration: none;
      padding: 16px;
    }
    .kpis small {
      font-weight: 550;
    }
    .kpis strong {
      color: var(--ink);
      font-size: 28px;
    }
    .kpis .CRITICAL:before {
      margin-right: 10px;
      color: var(--red);
    }
    .strip {
      padding: 10px 15px;
      border: 1px solid var(--line);
      background: var(--tint);
      border-radius: 9px;
      font-size: 13px;
    }
    @keyframes show {
      from {
        opacity: 0;
        transform: translateY(6px);
      }
    }
    @media (max-width: 1150px) {
      .kpis {
        grid-template-columns: repeat(3, 1fr);
      }
    }
    @media (max-width: 640px) {
      .kpis {
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .kpis a {
        padding: 12px;
      }
      .kpis a:last-child {
        grid-column: span 2;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .kpis .between {
        gap: 5px;
        margin: 0;
      }
      .kpis strong {
        font-size: 23px;
      }
    }
  `,
})
export class Dashboard {
  s = inject(Store);
  kpis = computed<[string, number, string, string, Record<string, string>][]>(() => {
    const list = this.s.roster();
    return [
      ['Tracked subjects', list.length, 'users-round', '/criminals', {}],
      [
        'Active warrants',
        list.filter((c) => ['NBW Active', 'LOC Issued'].includes(c.warrantStatus)).length,
        'scale',
        '/criminals',
        { active: 'yes' },
      ],
      [
        'Critical threat',
        list.filter((c) => c.threatLevel === 'CRITICAL').length,
        'shield-alert',
        '/criminals',
        { threat: 'CRITICAL' },
      ],
      [
        'In custody',
        list.filter((c) => c.status.startsWith('Arrested')).length,
        'lock-keyhole',
        '/criminals',
        { status: 'Arrested / In Custody' },
      ],
      this.s.field()
        ? [
            'Bail violations',
            this.s.alerts().filter((a) => a.type === 'BAIL_VIOLATION').length,
            'siren',
            '/geofences',
            {},
          ]
        : ['Pending approvals', this.s.pending().length, 'clipboard-check', '/approvals', {}],
    ];
  });
  data = computed(() => {
    const list = this.s.subjects(),
      h = list.flatMap((c) => c.history),
      day = (d: Date) =>
        d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' });
    const days = Object.fromEntries(
      Array.from({ length: 14 }, (_, i) => [day(new Date(Date.now() - (13 - i) * 86400000)), 0]),
    );
    for (const p of h) {
      const k = day(new Date(p.timestamp));
      if (k in days) days[k]++;
    }
    return {
      days,
      categories: count(list, (c) => c.category),
      risk: Object.fromEntries(
        threats.map((t) => [t, list.filter((c) => c.threatLevel === t).length]),
      ),
      cities: Object.fromEntries(
        Object.entries(count(h, (p) => p.city))
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .reverse(),
      ),
    };
  });
}
