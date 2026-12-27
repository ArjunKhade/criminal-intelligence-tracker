/// <reference types="leaflet.markercluster" />
/// <reference types="leaflet-draw" />
/// <reference types="leaflet.heat" />
/// <reference types="leaflet-polylinedecorator" />
import {
  Component,
  ChangeDetectionStrategy,
  ElementRef,
  inject,
  input,
  output,
  signal,
  effect,
} from '@angular/core';
import { Criminal, Point, SightingPoint, Geofence } from '../core/models';
import { estimate, intersections } from '../core/geo.utils';
import { ThemeService } from './ui';
const L = (window as unknown as { L: typeof import('leaflet') }).L;
const bases: Record<string, [string, string]> = {
  Street: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png', '© OpenStreetMap contributors'],
  Dark: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png', '© OpenStreetMap contributors'],
  Satellite: [
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    'Tiles © Esri, Maxar, Earthstar Geographics',
  ],
  Terrain: [
    'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    '© OpenStreetMap contributors • OpenTopoMap CC-BY-SA',
  ],
};
export const colors = ['#1566ed', '#d53392', '#069683', '#ff7d00', '#734ace'];
export const overlays = [
  'Route',
  'Waypoints',
  'Arrows',
  'Ant path',
  'Heatmap',
  'Clusters',
  'Geofences',
  'Estimate',
  'Intersections',
];
@Component({
  selector: 'map-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  styles: ':host{display:block;height:320px;border-radius:10px;overflow:hidden;min-width:0}',
})
export class MapView {
  list = input<Criminal[]>([]);
  fences = input<Geofence[]>([]);
  overview = input(false);
  draw = input(false);
  draft = output<Partial<Geofence>>();
  layers = input(['Route', 'Waypoints']);
  base = input('');
  palette = input<string[]>(colors);
  radius = input(15);
  hours = input(8);
  theme = inject(ThemeService);
  el = inject(ElementRef<HTMLElement>);
  ready = signal(false);
  map!: L.Map;
  group!: L.LayerGroup;
  tile?: L.TileLayer;
  observer?: ResizeObserver;
  beacon?: L.CircleMarker;
  markers = new Map<string, L.Marker>();
  bounds = L.latLngBounds([]);
  constructor() {
    effect(() => {
      if (!this.ready()) return;
      const name = this.base() || (this.theme.dark() ? 'Dark' : 'Street');
      this.el.nativeElement.classList.toggle('night-map', name === 'Dark');
      const [url, attribution] = bases[name];
      this.tile?.remove();
      this.tile = L.tileLayer(url, { attribution, maxZoom: 18, maxNativeZoom: 17 }).addTo(this.map);
    });
    effect(() => {
      if (this.ready()) this.render();
    });
  }
  ngAfterViewInit() {
    this.map = L.map(this.el.nativeElement, { scrollWheelZoom: false, maxZoom: 18 }).setView(
      [22, 80],
      4,
    );
    this.group = L.layerGroup().addTo(this.map);
    this.observer = new ResizeObserver(() => this.map.invalidateSize());
    this.observer.observe(this.el.nativeElement);
    if (this.draw()) {
      this.map.addControl(
        new L.Control.Draw({
          draw: {
            marker: false,
            circlemarker: false,
            polyline: false,
            rectangle: false,
            polygon: { allowIntersection: false },
            circle: {},
          },
        }),
      );
      this.map.on('draw:created', (e) => {
        const l = (e as L.LeafletEvent & { layer: L.Layer }).layer;
        if (l instanceof L.Circle)
          this.draft.emit({
            shape: 'circle',
            center: l.getLatLng(),
            radius: Math.round(l.getRadius()),
          });
        else if (l instanceof L.Polygon)
          this.draft.emit({ shape: 'polygon', coordinates: l.getLatLngs()[0] as L.LatLng[] });
      });
    }
    this.ready.set(true);
  }
  render() {
    const on = (s: string) => this.layers().includes(s);
    this.group.clearLayers();
    this.bounds = L.latLngBounds([]);
    this.markers.clear();
    const cluster =
      this.overview() || on('Clusters')
        ? L.markerClusterGroup({ maxClusterRadius: 35 }).addTo(this.group)
        : undefined;
    this.list().forEach((c, i) => {
      const points = c.history.slice(0, this.overview() ? 1 : undefined).reverse(),
        color = this.palette()[i] || colors[0];
      points.forEach((p, j) => {
        this.bounds.extend(p);
        if (!on('Waypoints')) return;
        const last = j === points.length - 1;
        const icon = L.divIcon({
          className: 'pin-wrap',
          html:
            '<div class="pin ' +
            (last ? 'last' : '') +
            '" style="height:100%;background:' +
            (this.overview() ? color : last ? '#de354c' : j ? color : '#09865b') +
            '">' +
            (this.overview() ? '•' : j + 1) +
            '</div>',
          iconSize: [24, 24],
        });
        const a = document.createElement('a');
        a.href = '/criminals/' + encodeURIComponent(c.id);
        a.innerText = c.alias + ' · ' + p.city + ' ↗';
        const marker = L.marker(p, { icon, title: c.alias + ' · ' + p.city })
          .bindPopup(a)
          .addTo(cluster ?? this.group);
        this.markers.set(p.id, marker);
      });
      if (points.length < 2) return;
      if (on('Route'))
        L.polyline(points, { color, weight: 3, dashArray: on('Arrows') ? '' : '7 5' }).addTo(
          this.group,
        );
      if (on('Arrows'))
        L.polylineDecorator(L.polyline(points), {
          patterns: [
            {
              offset: 22,
              repeat: 80,
              symbol: L.Symbol.arrowHead({
                pixelSize: 9,
                pathOptions: { color, fillOpacity: 1, weight: 2 },
              }),
            },
          ],
        }).addTo(this.group);
      if (on('Ant path'))
        (
          window as unknown as {
            'leaflet-ant-path': { antPath: (p: Point[], o: object) => L.Layer };
          }
        )['leaflet-ant-path']
          .antPath(points, { color, pulseColor: '#ffffff', weight: 4 })
          .addTo(this.group);
      if (on('Estimate')) {
        const end = estimate(c.history);
        L.polyline([c.history[0], end], { color, dashArray: '4 7' }).addTo(this.group);
        L.circle(end, { radius: 40000, color })
          .bindTooltip('ESTIMATED — NOT CONFIRMED SIGHTING')
          .addTo(this.group);
        this.bounds.extend(end);
      }
    });
    if (on('Heatmap'))
      L.heatLayer(
        this.list().flatMap((c) =>
          c.history.map((p) => [p.lat, p.lng, 1] as [number, number, number]),
        ),
        { radius: 32, minOpacity: 0.7 },
      ).addTo(this.group);
    if (on('Intersections'))
      for (const x of intersections(this.list(), this.radius(), this.hours())) {
        const label = document.createElement('span');
        label.textContent = x.a.alias + ' × ' + x.b.alias;
        L.circleMarker(x.p, { radius: 15, color: '#ed9600', weight: 4, fillOpacity: 0.3 })
          .bindTooltip(label)
          .addTo(this.group);
      }
    if (on('Geofences') || this.draw())
      for (const g of this.fences()) {
        const opts = {
          color: g.color,
          weight: 2,
          fillOpacity: g.active ? 0.22 : 0.04,
          dashArray: g.active ? '' : '6 6',
        };
        const shape =
          g.shape === 'circle'
            ? L.circle(g.center!, { ...opts, radius: g.radius! })
            : L.polygon(g.coordinates!, opts);
        const text = document.createElement('span');
        text.textContent = g.name;
        shape.bindTooltip(text).addTo(this.group);
        if (this.draw() || !this.list().length) this.bounds.extend(shape.getBounds());
      }
    this.fit();
  }
  fit() {
    if (this.bounds.isValid())
      this.map.fitBounds(this.bounds, { padding: [32, 32], maxZoom: 12, animate: false });
  }
  focus(p: SightingPoint) {
    this.map.setView(p, 12);
    this.markers.get(p.id)?.openPopup();
  }
  highlight(p: SightingPoint, on: boolean) {
    this.markers.get(p.id)?.getElement()?.firstElementChild?.classList.toggle('hot', on);
  }
  move(p?: Point) {
    if (!p) {
      this.beacon?.remove();
      this.beacon = undefined;
      return;
    }
    if (!this.beacon)
      this.beacon = L.circleMarker(p, {
        radius: 10,
        fillColor: '#08e6ff',
        fillOpacity: 1,
        color: '#081b37',
        pane: 'tooltipPane',
      }).addTo(this.map);
    this.beacon.setLatLng(p);
  }
  ngOnDestroy() {
    this.observer?.disconnect();
    this.map?.remove();
  }
}
