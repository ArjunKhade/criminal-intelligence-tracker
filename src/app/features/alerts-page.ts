import { Language, TranslatePipe } from '../core/language';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { Store } from '../core/store';
import { csv } from '../core/export';
import { Icon, Ist, TimeAgo } from '../shared/ui';

@Component({
  imports: [TranslatePipe, RouterLink, Icon, Ist, TimeAgo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack">
      <header class="between">
        <div>
          <h1>
            {{ 'Alerts center' | tr }}
            <small>{{ filtered().length }} {{ 'events' | tr }}</small>
          </h1>
          <small>{{
            'Real-time sighting hits, geofence breaches, bail violations & dispatch log' | tr
          }}</small>
        </div>
        <div class="row">
          <button (click)="s.feedPaused.set(!s.feedPaused())">
            <i [ico]="s.feedPaused() ? 'play' : 'pause'"></i>
            {{ (s.feedPaused() ? 'Resume feed' : 'Pause feed') | tr }}
          </button>
          <button (click)="markShown()" [disabled]="!unreadShown().length">
            <i ico="check-check"></i>{{ 'Mark shown read (' | tr }}{{ unreadShown().length }})
          </button>
          @if (s.can('export')) {
            <button (click)="exportCsv()"><i ico="download"></i>{{ 'Export CSV' | tr }}</button>
          }
        </div>
      </header>

      <section class="panel stack filters">
        <div class="row">
          <input
            type="search"
            class="grow"
            [placeholder]="'Search subject, message or station…' | tr"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
          />
          <select
            [attr.aria-label]="'All severities' | tr"
            [value]="severity()"
            (change)="severity.set($any($event.target).value)"
          >
            <option value="">{{ 'All severities' | tr }}</option>
            <option value="CRITICAL">{{ 'CRITICAL' | tr }}</option>
            <option value="WARNING">{{ 'WARNING' | tr }}</option>
            <option value="INFO">{{ 'INFO' | tr }}</option>
          </select>
          <select
            [attr.aria-label]="'All types' | tr"
            [value]="kind()"
            (change)="kind.set($any($event.target).value)"
          >
            <option value="">{{ 'All types' | tr }}</option>
            @for (t of types(); track t) {
              <option [value]="t">{{ t | tr }}</option>
            }
          </select>
        </div>
        <div class="segment" [attr.aria-label]="'Alert status' | tr">
          @for (tab of tabs; track tab) {
            <button [attr.aria-pressed]="state() === tab" (click)="state.set(tab)">
              {{ tab | tr }}
            </button>
          }
        </div>
      </section>

      <section class="panel stack list">
        @for (a of filtered(); track a.id) {
          <article class="item alert-card" [class.unread]="!a.read">
            <span [class]="'badge ' + a.severity.toLowerCase()">
              <i
                [ico]="
                  a.severity === 'CRITICAL'
                    ? 'siren'
                    : a.severity === 'WARNING'
                      ? 'triangle-alert'
                      : 'map-pin'
                "
              ></i>
            </span>
            <div class="grow stack-sm">
              <div class="between">
                <div class="row">
                  <a [routerLink]="['/criminals', a.subjectId]" (click)="s.read(a.id)"
                    ><strong>{{ a.subjectAlias }}</strong></a
                  >
                  <span
                    [class]="
                      'pill ' +
                      (a.severity === 'CRITICAL'
                        ? 'CRITICAL'
                        : a.severity === 'WARNING'
                          ? 'WARNING'
                          : '')
                    "
                    >{{ a.severity | tr }}</span
                  >
                  <span class="pill">{{ a.type.replaceAll('_', ' ') | tr }}</span>
                  @if (a.dispatchedToPcr) {
                    <span class="pill success">{{ 'PCR Dispatched' | tr }}</span>
                  }
                </div>
                <small
                  >{{ a.timestamp | ago: minute() }} · {{ a.timestamp | ist }}
                  {{ 'IST' | tr }}</small
                >
              </div>
              <p>{{ a.message | tr }}</p>
              <small>{{ a.jurisdiction.policeStationName || a.jurisdiction.district | tr }}</small>
            </div>
            <div class="row actions">
              @if (s.find(a.subjectId)) {
                <a class="btn" routerLink="/map" [queryParams]="{ targetIds: a.subjectId }"
                  ><i ico="map"></i>{{ 'Map' | tr }}</a
                >
              }
              @if (!a.read) {
                <button (click)="s.read(a.id)"><i ico="check"></i>{{ 'Ack' | tr }}</button>
              }
              @if (!a.dispatchedToPcr && s.can('sight') && s.find(a.subjectId)) {
                <button class="primary" (click)="s.read(a.id, true)">
                  <i ico="siren"></i>{{ 'Dispatch PCR' | tr }}
                </button>
              }
            </div>
          </article>
        } @empty {
          <p class="empty">{{ 'No alerts match the selected filters.' | tr }}</p>
        }
      </section>
    </div>
  `,
  styles: `
    .filters select {
      width: auto;
      min-width: 150px;
    }
    .segment {
      width: fit-content;
    }
    .alert-card {
      display: flex;
      gap: 14px;
      align-items: flex-start;
      padding: 14px 4px;
    }
    .alert-card:first-child {
      border-top: 0;
    }
    .alert-card.unread {
      box-shadow: inset 3px 0 var(--blue);
      padding-left: 12px;
    }
    .stack-sm {
      display: grid;
      gap: 5px;
      min-width: 0;
    }
    .badge {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      flex: none;
      background: color-mix(in srgb, currentColor 12%, transparent);
    }
    .critical {
      color: var(--red);
    }
    .warning {
      color: var(--amber);
    }
    .info {
      color: var(--blue);
    }
    @media (max-width: 768px) {
      .alert-card {
        flex-wrap: wrap;
      }
      .alert-card .actions,
      .filters input.grow {
        flex-basis: 100%;
      }
      .filters select {
        flex: 1;
        min-width: 120px;
      }
      .segment {
        width: 100%;
      }
      .segment button {
        flex: 1;
      }
    }
  `,
})
export class AlertsPage {
  private language = inject(Language);
  s = inject(Store);

  minute = toSignal(interval(60000), { initialValue: 0 });
  tabs = ['All', 'Unread', 'Read', 'Dispatched'];
  state = signal('All');
  severity = signal('');
  kind = signal('');
  query = signal('');

  types = computed(() => [...new Set(this.s.alerts().map((a) => a.type))]);
  filtered = computed(() => {
    const q = this.query().toLowerCase().trim();
    return this.s.alerts().filter((a) => {
      if (this.state() === 'Unread' && a.read) return false;
      if (this.state() === 'Read' && !a.read) return false;
      if (this.state() === 'Dispatched' && !a.dispatchedToPcr) return false;
      if (this.severity() && a.severity !== this.severity()) return false;
      if (this.kind() && a.type !== this.kind()) return false;
      if (
        q &&
        ![
          a.subjectAlias,
          a.message,
          a.type,
          a.jurisdiction.district,
          a.jurisdiction.policeStationCode,
          a.jurisdiction.policeStationName,
        ]
          .flatMap((value) => [value, this.language.text(value)])
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
        return false;
      return true;
    });
  });
  unreadShown = computed(() => this.filtered().filter((a) => !a.read));

  markShown() {
    this.s.read(
      undefined,
      false,
      this.unreadShown().map((a) => a.id),
    );
  }

  exportCsv() {
    if (!this.s.can('export')) return;
    const rows = this.filtered().map((a) => [
      a.timestamp,
      a.subjectAlias,
      a.severity,
      a.type,
      a.message,
      a.jurisdiction.policeStationCode ?? '',
      a.read ? 'READ' : 'UNREAD',
      a.dispatchedToPcr ? 'DISPATCHED' : '',
    ]);
    this.s.log('EXPORT_CSV', `Alerts export (${rows.length} rows)`);
    const url = URL.createObjectURL(
      new Blob(
        [
          csv([
            ['Timestamp', 'Subject', 'Severity', 'Type', 'Message', 'Station', 'Read', 'PCR'],
            ...rows,
          ]),
        ],
        { type: 'text/csv' },
      ),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cimts-alerts.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}
