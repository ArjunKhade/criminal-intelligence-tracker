import { Language, TranslatePipe } from '../core/language';
import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Chart, count } from '../shared/chart';
import { Store } from '../core/store';
import { threats } from '../core/models';
import { intersections } from '../core/geo.utils';
@Component({
  imports: [TranslatePipe, Chart, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="stack">
    <h1>{{ 'Intelligence analytics' | tr }}</h1>
    <section class="panel">
      <h3>{{ 'Associate network' | tr }}</h3>
      <chart-view [height]="360" [custom]="network()" />
    </section>
    <div class="grid">
      <section class="panel">
        <h3>{{ 'Threat by category' | tr }}</h3>
        <chart-view [custom]="stacked()" [height]="300" />
      </section>
      <section class="panel">
        <h3>{{ 'Sightings by hour · IST' | tr }}</h3>
        <chart-view [data]="hours()" [height]="300" />
      </section>
    </div>
    <section class="panel">
      <h3>{{ 'Meeting convergence · 15 km / 8 h' | tr }}</h3>
      @for (m of matches(); track $index) {
        <div class="item between">
          <b>{{ m.a.alias }} × {{ m.b.alias }}</b
          ><span
            >{{ m.p.city | tr }} · {{ m.distance.toFixed(1) }} {{ 'km ·' | tr }}
            {{ m.delta.toFixed(1) }} {{ 'h' | tr }}</span
          ><a routerLink="/map" [queryParams]="{ targetIds: m.a.id + ',' + m.b.id }">{{
            'Inspect on map ↗' | tr
          }}</a>
        </div>
      } @empty {
        <p class="empty">{{ 'No intersections in scope' | tr }}</p>
      }
    </section>
    <section class="panel">
      <h3>{{ 'Station workload' | tr }}</h3>
      <chart-view kind="horizontal" [data]="stations()" />
    </section>
  </div>`,
})
export class Analytics {
  private language = inject(Language);
  s = inject(Store);
  list = this.s.subjects;
  matches = computed(() => intersections(this.list()));
  stations = computed(() =>
    count(this.list(), (c) => c.homeJurisdiction.policeStationCode ?? 'HQ'),
  );
  hours = computed(() => {
    const h = Array<number>(24).fill(0);
    for (const p of this.list().flatMap((c) => c.history))
      h[new Date(Date.parse(p.timestamp) + 19800000).getUTCHours()]++;
    return Object.fromEntries(h.map((n, i) => [String(i).padStart(2, '0') + 'h', n]));
  });
  stacked = computed(() => {
    const cats = [...new Set(this.list().map((c) => c.category))];
    return {
      grid: { top: 44, left: 10, bottom: 12, right: 14, containLabel: true },
      legend: { textStyle: { color: this.list().length ? '#8293ad' : '#7691ac' } },
      xAxis: { type: 'value', minInterval: 1 },
      yAxis: { type: 'category', data: cats.map((c) => this.language.text(c).split(' /')[0]) },
      series: threats.map((t) => ({
        name: this.language.text(t),
        type: 'bar',
        stack: 'total',
        data: cats.map(
          (cat) => this.list().filter((x) => x.category === cat && x.threatLevel === t).length,
        ),
      })),
    };
  });
  network = computed(() => {
    const list = this.list(),
      external = list.flatMap((c) => c.knownAssociates.filter((a) => a.isExternal)),
      links = list.flatMap((c) =>
        c.knownAssociates
          .filter(
            (a) =>
              a.isExternal ||
              (this.s.ids().includes(a.associateId) && (!a.bidirectional || c.id < a.associateId)),
          )
          .map((a) => ({ source: c.id, target: a.associateId, value: this.language.text(a.role) })),
      );
    const data = [
      ...list.map((c) => ({
        id: c.id,
        name: c.alias,
        value: this.language.text(c.threatLevel),
        symbolSize:
          18 +
          threats.indexOf(c.threatLevel) * 5 +
          links.filter((l) => [l.source, l.target].includes(c.id)).length * 3,
        itemStyle: {
          color: ['#12a68b', '#4085f8', '#f59827', '#ee4955'][threats.indexOf(c.threatLevel)],
        },
      })),
      ...external.map((a) => ({ id: a.associateId, name: a.alias, symbolSize: 17 })),
    ];
    return {
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          draggable: true,
          force: { repulsion: 240, edgeLength: 105 },
          data,
          links,
          label: { show: true, position: 'bottom' },
          lineStyle: { color: '#8296ac', width: 2 },
        },
      ],
    };
  });
}
