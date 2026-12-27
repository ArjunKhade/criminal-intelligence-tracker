import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  viewChild,
  ElementRef,
} from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatMenuModule } from '@angular/material/menu';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginator } from '@angular/material/paginator';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { SelectionModel } from '@angular/cdk/collections';
import { Icon, TimeAgo } from '../shared/ui';
import { Store } from '../core/store';
import { Subjects } from '../core/subjects';
import { Criminal, categories, statuses, warrants, threats } from '../core/models';
@Component({
  imports: [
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
      max-width: 390px;
      position: relative;
    }
    .search input {
      padding-left: 36px;
    }
    .search i {
      position: absolute;
      left: 11px;
      top: 11px;
      color: var(--muted);
    }
    .filters {
      gap: 10px;
    }
    .filters label {
      display: flex;
      align-items: center;
      color: var(--muted);
      font-size: 11px;
      text-transform: uppercase;
    }
    .filters select {
      font-weight: 550;
      width: auto;
      max-width: 185px;
      padding: 6px 8px;
      min-height: 32px;
      border-radius: 20px;
      font-size: 12px;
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
      font-size: 12px;
    }
    .records td,
    .records th {
      color: var(--ink);
      padding: 12px 9px;
      border-color: var(--line);
    }
    .records th {
      background: var(--app);
      text-transform: capitalize;
    }
    .records tr:hover {
      background: var(--app);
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
      font-size: 13px;
    }
    .actions {
      gap: 0;
      flex-wrap: nowrap;
    }
    .actions .icon {
      width: 31px;
      height: 32px;
      color: var(--muted);
    }
    .actions .icon:hover {
      color: var(--blue);
    }
    .actions i {
      font-size: 16px;
    }
    @media (max-width: 768px) {
      .filters label {
        display: grid;
        flex: 1;
        min-width: 120px;
      }
      .filters select {
        width: 100%;
        max-width: 100%;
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
      .card {
        padding: 12px;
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
  s = inject(Store);
  ops = inject(Subjects);
  q = inject(ActivatedRoute).snapshot.queryParams;
  mobile = toSignal(inject(BreakpointObserver).observe('(max-width:768px)'));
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
  choices = computed(() => [
    [
      { key: 'category', values: categories },
      { key: 'threat', values: threats },
    ],
    [
      { key: 'status', values: statuses },
      { key: 'warrant', values: ['Active warrants', ...warrants] },
      {
        key: 'station',
        values: [...new Set(this.s.roster().map((x) => x.homeJurisdiction.policeStationCode))],
      },
    ],
  ]);
  sort = signal<Sort>({ active: '', direction: '' });
  page = signal(0);
  size = signal(10);
  selected = new SelectionModel<string>(true);
  search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  filtered = computed(() => {
    const f = this.filters(),
      o = this.sort();
    const list = this.s
      .roster()
      .filter(
        (c) =>
          (!f.search ||
            [c.alias, c.fullName, c.id, ...c.linkedFirNumbers]
              .join(' ')
              .toLowerCase()
              .includes(f.search.toLowerCase())) &&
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
