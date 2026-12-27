import {
  Component,
  ChangeDetectionStrategy,
  inject,
  input,
  effect,
  untracked,
  computed,
} from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { Store } from '../core/store';
import { Subjects } from '../core/subjects';
import { ExportService } from '../core/export';
import { Dialogs } from '../shared/dialog';
import { Icon } from '../shared/ui';
import { Records } from '../shared/records';
import { MapView } from '../shared/map-view';
@Component({
  imports: [RouterLink, Icon, Records, MapView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="stack">
    <a routerLink="/criminals">← Subject registry</a>
    @if (record(); as c) {
      <header class="between">
        <div>
          <h1>
            {{ c.alias }} <small>{{ c.id }}</small>
          </h1>
          <p>{{ c.fullName }} · {{ c.classification }}</p>
        </div>
        <div class="row">
          @if (s.can('sight', c)) {
            <button class="primary" (click)="ops.sight(c)">
              <i ico="map-pin-plus"></i>Log next sighting
            </button>
          }
          <a routerLink="/map" class="btn" [queryParams]="{ targetIds: c.id }"
            ><i ico="map"></i>Track on map</a
          >
          @if (s.can('edit', c)) {
            <button (click)="ops.edit(c)">Edit dossier</button>
          }
          @if (s.can('pdf', c)) {
            <button (click)="exports.run(c, 'PDF')"><i ico="download"></i>Export PDF</button>
          }
        </div>
      </header>
      <div class="row">
        <span [class]="'pill ' + c.threatLevel">{{ c.threatLevel }}</span
        ><span class="pill">{{ c.category }}</span
        ><span class="pill">{{ c.status }}</span
        ><span class="pill WARNING">{{ c.warrantStatus }}</span>
      </div>
      <div class="grid">
        <div class="stack">
          @if (!s.field()) {
            <section class="panel stack">
              <h3>Identity & legal profile</h3>
              <div class="row">
                @for (f of c.linkedFirNumbers; track f) {
                  <a class="pill" routerLink="/cases" [queryParams]="{ fir: f }">{{ f }}</a>
                }
                @for (l of c.legalSections; track $index) {
                  <span class="pill"
                    >{{ l.code }} §{{ l.section }}
                    {{ l.legacyIpc ? '· IPC ' + l.legacyIpc : '' }}</span
                  >
                }
              </div>
              @for (
                pair of [
                  ['Station', c.homeJurisdiction.policeStationName],
                  ['Father / spouse', c.fatherOrSpouseName],
                  ['Syndicate', c.gangOrSyndicate],
                  ['Marks', c.identification.marks.join(', ')],
                  ['Languages', c.identification.languages.join(', ')],
                  ['Vehicles', c.identification.knownVehicles.join(', ')],
                  ['Government ID', c.identification.maskedGovtId],
                  ['Modus operandi', c.identification.modusOperandi.join(', ')],
                ];
                track pair[0]
              ) {
                <div class="between">
                  <small>{{ pair[0] }}</small
                  >{{ pair[1] || '—' }}
                </div>
              }
              <div class="row">
                @for (tag of c.tags; track $index) {
                  <span class="pill">{{ tag }}</span>
                }
              </div>
            </section>
          }
          <section class="panel">
            <h3>Movement corridor</h3>
            <map-view [list]="[c]" />
          </section>
          <record-panel class="panel" kind="Timeline" [subject]="c" />
        </div>
        <div class="stack">
          @if (s.can('status', c) || s.can('loc', c)) {
            <section class="panel">
              <h3>Operational controls</h3>
              <div class="row">
                @if (s.can('status', c)) {
                  <button (click)="ops.status(c)">Status & warrant</button>
                }
                @if (s.can('loc', c)) {
                  <button (click)="ops.loc(c)">
                    {{ c.warrantStatus === 'LOC Issued' ? 'Revoke LOC' : 'Propose LOC' }}
                  </button>
                }
                <button class="link" (click)="evidence.scrollIntoView()">Evidence ↓</button>
              </div>
            </section>
          }
          @if (!s.field()) {
            <record-panel class="panel" kind="Network" [subject]="c" />
          }
          <record-panel class="panel" kind="Case diary" [subject]="c" />
          <section #evidence class="panel"><record-panel kind="Evidence" [subject]="c" /></section>
        </div>
      </div>
    } @else {
      <section class="panel empty">
        This dossier requires authorization or is outside your current posting.
      </section>
    }
  </div>`,
})
export class Dossier {
  id = input.required<string>();
  s = inject(Store);
  ops = inject(Subjects);
  exports = inject(ExportService);
  dialogs = inject(Dialogs);
  router = inject(Router);
  record = computed(() => this.s.find(this.id()));
  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.enter(id));
    });
  }
  async enter(id: string) {
    if (!this.s.find(id)) {
      if (!this.s.can('access')) return;
      const reason = await this.dialogs.reason(
        'Restricted dossier',
        'Continue',
        'Give a lawful access reason. Access is logged and may require independent approval.',
      );
      const c = this.s.db().subjects.find((c) => c.id === id);
      if (!reason || !c || !this.s.access(c, reason) || !this.s.find(id)) {
        this.router.navigateByUrl('/criminals');
        return;
      }
    }
    this.s.log('DOSSIER_VIEW', id);
  }
}
