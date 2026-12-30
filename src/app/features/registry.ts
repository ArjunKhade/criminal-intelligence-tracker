import { Language, TranslatePipe } from '../core/language';
import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  effect,
  viewChild,
  ElementRef,
} from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatMenuModule } from '@angular/material/menu';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { SelectionModel } from '@angular/cdk/collections';
import { Icon, TimeAgo } from '../shared/ui';
import { Store } from '../core/store';
import { Saved } from '../core/saved';
import { Subjects } from '../core/subjects';
import { csv } from '../core/export';
import { Criminal, categories, statuses, warrants, threats } from '../core/models';

// Keep paginator text scoped to the registry and refresh Material on each language switch.
function registryPaginator() {
  const lang = inject(Language);
  const intl = new MatPaginatorIntl();
  const defaults = new MatPaginatorIntl();
  effect(() => {
    const hi = lang.hindi();
    intl.itemsPerPageLabel = hi ? 'प्रति पृष्ठ रिकॉर्ड' : defaults.itemsPerPageLabel;
    intl.nextPageLabel = hi ? 'अगला पृष्ठ' : defaults.nextPageLabel;
    intl.previousPageLabel = hi ? 'पिछला पृष्ठ' : defaults.previousPageLabel;
    intl.firstPageLabel = hi ? 'पहला पृष्ठ' : defaults.firstPageLabel;
    intl.lastPageLabel = hi ? 'अंतिम पृष्ठ' : defaults.lastPageLabel;
    intl.getRangeLabel = hi
      ? (page, size, total) => {
          const start = page * size;
          return total + ' में से ' + (total ? start + 1 : 0) + '–' + Math.min(total, start + size);
        }
      : defaults.getRangeLabel;
    intl.changes.next();
  });
  return intl;
}

@Component({
  providers: [{ provide: MatPaginatorIntl, useFactory: registryPaginator }],
  imports: [
    TranslatePipe,
    MatTableModule,
    RouterLink,
    MatMenuModule,
    MatSortModule,
    MatPaginator,
    ReactiveFormsModule,
    NgTemplateOutlet,
    Icon,
    TimeAgo,
  ],
  host: { '(window:keydown./)': 'focus($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './registry.html',
  styles: `
    .search {
      max-width: 440px;
      position: relative;
    }
    .search input {
      padding-left: 38px;
      border-color: var(--field);
      color: var(--ink);
      font-weight: 500;
    }
    .search input::placeholder {
      color: var(--ink);
      opacity: 0.72;
    }
    .search i {
      position: absolute;
      left: 11px;
      top: 11px;
      color: var(--ink);
    }
    .filters {
      gap: 11px;
    }
    .chip-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px 16px;
      flex-wrap: wrap;
      padding-top: 10px;
      border-top: 1px solid var(--line);
    }
    .chip-row + .chip-row {
      border-top: none;
      padding-top: 0;
    }
    .chip-group {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .chip-group + .chip-group {
      padding-left: 0;
      border-left: none;
    }
    .group-lbl {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: var(--ink);
      margin-right: 4px;
    }
    .fchip {
      min-height: 29px;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 600;
      border: 1px solid var(--line);
      background: var(--app);
      color: var(--muted);
    }
    .fchip:hover,
    .fchip.on {
      border-color: var(--blue);
      background: var(--tint);
      color: var(--blue);
    }
    .fchip.t-critical.on {
      border-color: var(--red);
      color: var(--red);
      background: color-mix(in srgb, var(--red) 12%, transparent);
    }
    .fchip.t-high.on {
      border-color: var(--amber);
      color: var(--amber);
      background: color-mix(in srgb, var(--amber) 12%, transparent);
    }
    .fchip.t-low.on {
      border-color: var(--green);
      color: var(--green);
      background: color-mix(in srgb, var(--green) 12%, transparent);
    }
    .right-filters {
      gap: 10px;
    }
    .inline-select {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: var(--muted);
    }
    .inline-select select {
      min-height: 29px;
      padding: 4px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      width: auto;
      max-width: 170px;
    }
    .column {
      padding: 10px 20px;
      text-transform: capitalize;
    }
    .records {
      padding: 0;
      overflow: hidden;
    }
    .records table,
    .records td {
      font-size: 13.5px;
    }
    .records td,
    .records th {
      color: var(--ink);
      padding: 13px 10px;
      border-color: var(--line);
    }
    .records th {
      background: var(--surface);
      color: var(--ink);
      font-weight: 700;
      font-size: 13px;
      text-transform: capitalize;
    }
    .click-row {
      cursor: pointer;
    }
    .records tr.click-row:hover {
      background: var(--app);
    }
    .cat-pill {
      background: var(--app);
      color: var(--ink);
    }
    .muted-pill {
      background: var(--app);
      color: var(--muted);
    }
    .identity {
      flex-wrap: nowrap;
    }
    .who {
      min-width: 112px;
    }
    .who a,
    .who small {
      display: block;
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
    }
    .who a {
      font-size: 14px;
      font-weight: 700;
    }
    .who small {
      font-size: 12.5px;
      color: var(--muted);
    }
    .actions {
      gap: 0;
      flex-wrap: nowrap;
      align-items: center;
    }
    .actions .icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
      vertical-align: middle;
      width: 31px;
      height: 32px;
      padding: 0;
      color: var(--muted);
    }
    .actions .icon:hover {
      color: var(--blue);
    }
    .actions i {
      font-size: 16px;
    }
    @media (max-width: 768px) {
      .filter-top {
        align-items: stretch;
        flex-direction: column;
      }
      .search {
        max-width: none;
      }
      .right-filters {
        width: 100%;
      }
      .inline-select {
        flex: 1;
        display: grid;
      }
      .inline-select select {
        width: 100%;
        max-width: 100%;
      }
      .fchip {
        padding: 3px 8px;
        font-size: 10.5px;
      }
      .chip-group + .chip-group {
        padding-left: 0;
        border-left: none;
      }
      .card {
        cursor: pointer;
        padding: 12px;
      }
      .card header {
        display: flex;
        align-items: center;
        gap: 2px;
      }
      .avatar {
        display: none;
      }
      .actions .icon {
        --mat-icon-button-state-layer-size: 26px;
        --mat-icon-button-icon-padding: 0;
        width: 26px;
        height: 26px;
        padding: 0;
        overflow: hidden;
      }
      .actions .mat-mdc-button-touch-target {
        display: none;
      }
      .who {
        min-width: 0;
        flex: 1;
      }
      .identity {
        flex: 1;
        min-width: 0;
      }
      .card .row {
        gap: 6px;
      }
    }
    @media (max-width: 380px) {
      .actions .icon {
        width: 24px;
        height: 24px;
      }
      .actions i {
        font-size: 15px;
      }
    }
  `,
})
export class Registry {
  private language = inject(Language);
  s = inject(Store);

  saved = inject(Saved);
  router = inject(Router);
  onlySaved = signal(false);
  ops = inject(Subjects);
  q = inject(ActivatedRoute).snapshot.queryParams;
  mobile = toSignal(inject(BreakpointObserver).observe('(max-width:768px)'));
  categoryList = categories;
  threatList = threats;
  statusList = statuses;
  warrantList = warrants;
  columns = ['Subject', 'Category', 'Threat', 'Status', 'Warrant', 'FIRs', 'Last seen', 'Actions'];
  shown = signal<string[]>(JSON.parse(localStorage.getItem('cols') ?? 'null') ?? this.columns);
  form = inject(FormBuilder).nonNullable.group({
    search: '',
    category: '',
    threat: String(this.q['threat'] ?? ''),
    status: String(this.q['status'] ?? ''),
    warrant: this.q['active'] ? 'Active warrants' : '',
    station: '',
  });
  filters = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  stations = computed(
    () =>
      [
        ...new Set(
          this.s
            .roster()
            .map((x) => x.homeJurisdiction.policeStationCode)
            .filter(Boolean),
        ),
      ] as string[],
  );
  hasFilters = computed(() => {
    const f = this.filters();
    return (
      this.onlySaved() ||
      !!(f.search || f.category || f.threat || f.status || f.warrant || f.station)
    );
  });
  sort = signal<Sort>({ active: '', direction: '' });
  page = signal(0);
  size = signal(10);
  selected = new SelectionModel<string>(true);
  search = viewChild.required<ElementRef<HTMLInputElement>>('search');

  filtered = computed(() => {
    const f = this.filters(),
      o = this.sort(),
      q = (f.search ?? '').toLowerCase();
    const list = this.s
      .roster()
      .filter(
        (c) =>
          (!this.onlySaved() || this.saved.has(c.id)) &&
          (!q ||
            [
              c.alias,
              c.id,
              c.gangOrSyndicate,
              ...(this.s.open(c)
                ? [
                    c.fullName,
                    ...c.linkedFirNumbers,
                    ...c.tags,
                    ...c.tags.map((tag) => this.language.text(tag)),
                    ...c.identification.knownVehicles,
                    c.history[0]?.city ?? '',
                    this.language.text(c.history[0]?.city),
                  ]
                : []),
            ]
              .join(' ')
              .toLowerCase()
              .includes(q)) &&
          (!f.threat || c.threatLevel === f.threat) &&
          (!f.category || c.category === f.category) &&
          (!f.status || c.status === f.status) &&
          (!f.warrant ||
            c.warrantStatus === f.warrant ||
            (f.warrant === 'Active warrants' &&
              ['NBW Active', 'LOC Issued'].includes(c.warrantStatus))) &&
          (!f.station || f.station === c.homeJurisdiction.policeStationCode),
      );
    const val = (x: Criminal) =>
      [
        x.alias,
        x.category,
        String(threats.indexOf(x.threatLevel)),
        x.status,
        x.warrantStatus,
        String(x.linkedFirNumbers.length),
        x.lastSeen,
      ][this.columns.indexOf(o.active)];
    return o.direction
      ? list.sort((a, b) => val(a).localeCompare(val(b)) * (o.direction === 'asc' ? 1 : -1))
      : list;
  });

  rows = computed(() =>
    this.filtered().slice(this.page() * this.size(), (this.page() + 1) * this.size()),
  );

  toggleFilter(key: 'category' | 'threat' | 'status', value: string) {
    const ctrl = this.form.controls[key];
    ctrl.setValue(ctrl.value === value ? '' : value);
    this.page.set(0);
  }

  openDossier(id: string) {
    this.router.navigate(['/criminals', id]);
  }

  exportRoster() {
    if (!this.s.can('export')) return;
    const rows = this.filtered()
      .filter((c) => this.s.open(c))
      .map((c) => [
        c.id,
        c.alias,
        c.fullName,
        c.category,
        c.threatLevel,
        c.status,
        c.warrantStatus,
        c.gangOrSyndicate,
        c.homeJurisdiction.policeStationCode ?? '',
        c.linkedFirNumbers.join('; '),
        c.history[0]?.city ?? '',
        c.lastSeen,
      ]);
    this.s.log('EXPORT_CSV', `Roster export (${rows.length} rows)`);
    const content = csv([
      [
        'ID',
        'Alias',
        'Full Name',
        'Category',
        'Threat',
        'Status',
        'Warrant',
        'Syndicate',
        'Station',
        'FIRs',
        'Last City',
        'Last Seen',
      ],
      ...rows,
    ]);
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cimts-roster.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  toggle(col: string) {
    this.shown.update((v) =>
      this.columns.filter((x) => (x === col ? !v.includes(x) : v.includes(x))),
    );
    localStorage.setItem('cols', JSON.stringify(this.shown()));
  }

  select(id: string) {
    if (this.selected.selected.length >= 5 && !this.selected.isSelected(id))
      this.s.notify('Select up to five subjects');
    else this.selected.toggle(id);
  }

  clear() {
    this.onlySaved.set(false);
    this.form.setValue({
      category: '',
      threat: '',
      warrant: '',
      status: '',
      station: '',
      search: '',
    });
    this.page.set(0);
  }

  focus(e: Event) {
    if (
      (e.target as HTMLElement).matches('input,textarea,select') ||
      document.querySelector('mat-dialog-container')
    )
      return;
    e.preventDefault();
    this.search().nativeElement.focus();
  }
}
