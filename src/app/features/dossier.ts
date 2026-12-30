import { TranslatePipe } from '../core/language';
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
import { MatMenuModule } from '@angular/material/menu';
import { Saved } from '../core/saved';
import { Store } from '../core/store';
import { Subjects } from '../core/subjects';
import { ExportService } from '../core/export';
import { Dialogs } from '../shared/dialog';
import { Icon } from '../shared/ui';
import { Records } from '../shared/records';
import { MapView } from '../shared/map-view';
@Component({
  imports: [TranslatePipe, RouterLink, MatMenuModule, Icon, Records, MapView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="stack">
    <a routerLink="/criminals">{{ '← Subject registry' | tr }}</a>
    @if (record(); as c) {
      <header class="between">
        <div class="row" style="gap:12px">
          <span
            class="avatar"
            style="width:46px;height:46px;font-size:17px;color:#0d213e"
            [style.background]="'hsl(' + ((c.alias.charCodeAt(0) * 19) % 360) + ' 70% 88%)'"
            >{{ c.fullName[0] + (c.fullName.split(' ')[1]?.[0] || '') }}</span
          >
          <div>
            <h1>
              {{ c.alias }} <small>{{ c.id }}</small>
            </h1>
            <p>{{ c.fullName }} · {{ c.classification | tr }}</p>
          </div>
        </div>
        <div class="row">
          @if (s.can('sight', c)) {
            <button class="primary" (click)="ops.sight(c)">
              <i ico="map-pin-plus"></i>{{ 'Log next sighting' | tr }}
            </button>
          }
          <a routerLink="/map" class="btn" [queryParams]="{ targetIds: c.id }"
            ><i ico="map"></i>{{ 'Track on map' | tr }}</a
          >
          @if (s.can('edit', c)) {
            <button (click)="ops.edit(c)">{{ 'Edit dossier' | tr }}</button>
          }
          @if (s.can('pdf', c)) {
            <button (click)="exports.run(c, 'PDF')">
              <i ico="download"></i>{{ 'Export PDF' | tr }}
            </button>
            @if (s.can('export', c)) {
              <button [matMenuTriggerFor]="moreExp" [attr.aria-label]="'More export formats' | tr">
                <i ico="chevron-down"></i>
              </button>
              <mat-menu #moreExp>
                <button mat-menu-item (click)="exports.run(c, 'CSV')">
                  {{ 'Export CSV' | tr }}
                </button>
                <button mat-menu-item (click)="exports.run(c, 'GeoJSON')">
                  {{ 'Export GeoJSON' | tr }}
                </button>
                <button mat-menu-item (click)="print()">{{ 'Print dossier' | tr }}</button>
              </mat-menu>
            }
          }
        </div>
      </header>
      <div class="row">
        <button class="link" [attr.aria-pressed]="saved.has(c.id)" (click)="saved.toggle(c.id)">
          <i [ico]="saved.has(c.id) ? 'bookmark-check' : 'bookmark'"></i
          >{{ (saved.has(c.id) ? 'Saved' : 'Save subject') | tr }}</button
        ><span [class]="'pill ' + c.threatLevel">{{ c.threatLevel | tr }}</span
        ><span class="pill">{{ c.category | tr }}</span
        ><span class="pill">{{ c.status | tr }}</span
        ><span [class]="c.warrantStatus === 'None' ? 'pill' : 'pill WARNING'">{{
          c.warrantStatus | tr
        }}</span>
        @if (c.isSealed) {
          <span class="pill CRITICAL">{{ 'SEALED · BREAK-GLASS' | tr }}</span>
        }
      </div>
      <div class="grid">
        <div class="stack">
          @if (!s.field()) {
            <section class="panel stack">
              <h3>{{ 'Identity & legal profile' | tr }}</h3>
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
                  <small>{{ pair[0] | tr }}</small>{{ pair[1] || '—' | tr }}
                </div>
              }
              <div class="row">
                @for (tag of c.tags; track $index) {
                  <span class="pill">{{ tag | tr }}</span>
                }
              </div>
            </section>
          }
          <section class="panel">
            <h3>{{ 'Movement corridor' | tr }}</h3>
            <map-view [list]="[c]" />
          </section>
          <record-panel class="panel" kind="Timeline" [subject]="c" />
        </div>
        <div class="stack">
          @if (s.can('status', c) || s.can('loc', c)) {
            <section class="panel">
              <h3>{{ 'Operational controls' | tr }}</h3>
              <div class="row">
                @if (s.can('status', c)) {
                  <button (click)="ops.status(c)">{{ 'Status & warrant' | tr }}</button>
                }
                @if (s.can('loc', c)) {
                  <button (click)="ops.loc(c)">
                    {{ (c.warrantStatus === 'LOC Issued' ? 'Revoke LOC' : 'Propose LOC') | tr }}
                  </button>
                }
                <button class="link" (click)="evidence.scrollIntoView()">
                  {{ 'Evidence ↓' | tr }}
                </button>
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
        {{ 'This dossier requires authorization or is outside your current posting.' | tr }}
      </section>
    }
  </div>`,
})
export class Dossier {
  id = input.required<string>();
  s = inject(Store);
  saved = inject(Saved);
  ops = inject(Subjects);
  exports = inject(ExportService);
  dialogs = inject(Dialogs);
  router = inject(Router);
  record = computed(() => this.s.find(this.id()));
  print() {
    window.print();
  }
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
