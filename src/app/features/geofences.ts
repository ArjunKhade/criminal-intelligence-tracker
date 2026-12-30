import { TranslatePipe } from '../core/language';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Geofence, zones } from '../core/models';
import { Store, uid, now } from '../core/store';
import { MapView } from '../shared/map-view';
import { Dialogs, field, pick, check, multi, num, area } from '../shared/dialog';
import { subjectsOptions } from '../core/subjects';
import { breach } from '../core/geo.utils';
@Component({
  imports: [TranslatePipe, MapView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="stack">
    <header class="between">
      <h1>{{ 'Geofences' | tr }}</h1>
      @if (s.can('zone')) {
        <button class="primary" (click)="edit({})">{{ 'Create zone' | tr }}</button>
      }
    </header>
    <section class="panel stack">
      @if (s.can('zone')) {
        <small>{{
          'Draw a circle or polygon on the map, or enter coordinates with Create zone.' | tr
        }}</small>
      }
      <map-view
        style="height:42vh"
        [draw]="s.can('zone')"
        [fences]="s.fences()"
        [layers]="layers"
        (draft)="edit($event)"
      />
    </section>
    <div class="grid">
      @for (g of s.fences(); track g.id) {
        <article class="panel stack">
          <div class="between">
            <h3 [style.border-left]="'5px solid ' + g.color" style="padding-left:8px">
              {{ g.name | tr }}
            </h3>
            <span [class]="g.active ? 'pill success' : 'pill WARNING'">{{
              (g.active ? 'Armed' : 'Disarmed') | tr
            }}</span>
          </div>
          <small
            >{{ g.zoneType | tr }} ·
            {{
              (g.shape === 'circle' ? g.radius + ' m' : g.coordinates?.length + ' vertices') | tr
            }}
            · {{ g.jurisdiction.district | tr }}</small
          >
          <p>{{ g.description | tr }}</p>
          <div class="row">
            @for (id of g.assignedSubjectIds; track id) {
              <span class="pill">{{ s.find(id)?.alias || ('Restricted' | tr) }}</span>
            }
            <span class="pill WARNING">{{ hits(g) }} {{ 'sightings inside' | tr }}</span>
          </div>
          <div class="row">
            @if (s.can('zone')) {
              <button (click)="toggle(g)">{{ (g.active ? 'Disarm' : 'Arm') | tr }}</button><button
                (click)="edit(g)"
              >
                {{ 'Edit' | tr }}
              </button>
            } @else if (s.user().role === 'sho_pi') {
              <button (click)="request(g)">{{ 'Request toggle' | tr }}</button>
            }
            @if (s.can('removeZone')) {
              <button class="danger" (click)="remove(g)">{{ 'Delete' | tr }}</button>
            }
          </div>
        </article>
      } @empty {
        <p class="empty">{{ 'No zones for this posting' | tr }}</p>
      }
    </div>
  </div>`,
})
export class Geofences {
  s = inject(Store);
  dialogs = inject(Dialogs);
  layers = ['Geofences'];
  hits(g: Geofence) {
    return this.s
      .subjects()
      .reduce((n, c) => n + c.history.filter((p) => breach(p, g, c.id)).length, 0);
  }
  async request(g: Geofence) {
    const c = this.s.subjects()[0],
      r = await this.dialogs.reason('Request change · ' + g.name);
    if (c && r) this.s.request('GEOFENCE_CHANGE', c, r, g.id);
  }
  toggle(g: Geofence) {
    this.s.save(
      'zone',
      'GEOFENCE_EDIT',
      g.name,
      (d) => (d.fences.find((x) => x.id === g.id)!.active = !g.active),
    );
  }
  async remove(g: Geofence) {
    const r = await this.dialogs.reason('Delete ' + g.name, 'Delete zone');
    if (r)
      this.s.save(
        'removeZone',
        'GEOFENCE_DELETE',
        g.name,
        (d) => (d.fences = d.fences.filter((x) => x.id !== g.id)),
        undefined,
        r,
      );
  }
  async edit(g: Partial<Geofence>) {
    const shapes = ['circle', 'polygon'] as const;
    const v = await this.dialogs.ask(
      g.id ? 'Edit geofence' : 'Create geofence',
      [
        field('name', 'Zone name', g.name),
        pick('type', 'Zone type', zones, g.zoneType ?? zones[0]),
        pick('shape', 'Shape', shapes, g.shape ?? 'circle'),
        { ...field('color', 'Colour', g.color ?? '#ee913e'), type: 'color' },
        { ...num('lat', 'Latitude', g.center?.lat ?? 19.076, -90, 90), when: ['shape', 'circle'] },
        {
          ...num('lng', 'Longitude', g.center?.lng ?? 72.878, -180, 180),
          when: ['shape', 'circle'],
        },
        {
          ...num('radius', 'Radius in metres', g.radius ?? 1500, 1, 2000000),
          when: ['shape', 'circle'],
        },
        {
          ...area(
            'coordinates',
            'Vertices · one latitude, longitude pair per line',
            g.coordinates?.map((p) => p.lat + ', ' + p.lng).join('\n'),
          ),
          when: ['shape', 'polygon'],
        },
        multi(
          'ids',
          'Assigned subjects · required for bail restrictions',
          subjectsOptions(this.s.subjects()),
          g.assignedSubjectIds,
        ),
        check('armed', 'Armed', g.active ?? true),
        area('notes', 'Risk note', g.description, true),
      ],
      'Save zone',
    );
    if (!v) return;
    const shape = v.option('shape', shapes),
      assignedSubjectIds = v.list('ids'),
      zoneType = v.option('type', zones);
    if (zoneType === 'Bail Restriction' && !assignedSubjectIds.length) {
      this.s.notify('A bail zone requires an assigned subject');
      return;
    }
    const coordinates =
      shape === 'polygon'
        ? v
            .text('coordinates')
            .split('\n')
            .map((line) => {
              const [lat, lng] = line.split(',').map(Number);
              return { lat, lng };
            })
        : undefined;
    if (
      coordinates &&
      (coordinates.length < 3 ||
        coordinates.some((p) => !(Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180)))
    ) {
      this.s.notify('Enter at least three valid coordinate pairs');
      return;
    }
    const x: Geofence = {
      id: g.id ?? uid(),
      name: v.text('name'),
      description: v.text('notes'),
      color: v.text('color'),
      shape,
      assignedSubjectIds,
      zoneType,
      active: v.bool('armed'),
      coordinates,
      center: shape === 'circle' ? { lat: v.number('lat'), lng: v.number('lng') } : undefined,
      radius: v.number('radius'),
      createdBy: g.createdBy ?? this.s.user().pisNumber,
      createdAt: g.createdAt ?? now(),
      jurisdiction: g.jurisdiction ?? this.s.user().jurisdiction,
    };
    this.s.save('zone', g.id ? 'GEOFENCE_EDIT' : 'GEOFENCE_CREATE', x.name, (d) => {
      d.fences = [x, ...d.fences.filter((f) => f.id !== x.id)];
    });
  }
}
