import { Language, TranslatePipe } from '../core/language';
import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '../core/store';
import { ApprovalRequest, OfficerUser, CaseFir, roles, caseStatuses } from '../core/models';
import { mayCheck, APP_CONSTANTS } from '../core/policy';
import { Dialogs, pick, field, check, area, multi } from '../shared/dialog';
import { Ist, OfficerAvatar } from '../shared/ui';
import { ExportService } from '../core/export';
import { subjectsOptions, legalFields, legal } from '../core/subjects';
@Component({
  imports: [TranslatePipe, ReactiveFormsModule, RouterLink, Ist, OfficerAvatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './governance.html',
  styles: `
    .filters > * {
      flex: 1;
      min-width: 138px;
    }
    .filters {
      align-items: end;
    }
    .item {
      font-size: 13px;
    }
    .audit {
      padding: 6px;
      overflow: auto;
    }
    .audit .line {
      display: grid;
      grid-template-columns: 1fr 1fr 1.2fr 1.6fr 1fr;
      gap: 10px;
      padding: 13px;
      font-size: 12px;
      overflow-wrap: anywhere;
    }
    .line.head {
      color: var(--muted);
      font-weight: 650;
    }
    @media (max-width: 768px) {
      .audit .line {
        grid-template-columns: 1fr 1fr;
      }
      .audit .head {
        display: none;
      }
      .line span:last-child {
        grid-column: 1/-1;
      }
    }
  `,
})
export class Governance {
  private language = inject(Language);
  s = inject(Store);
  dialogs = inject(Dialogs);
  exports = inject(ExportService);
  private activeRoute = inject(ActivatedRoute);
  route = this.activeRoute.snapshot;
  constructor() {
    this.activeRoute.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      if (this.page === 'cases') this.form.reset({ search: params.get('fir') ?? '' });
    });
  }
  page = this.route.data['action'] as string;
  canCheck = mayCheck;
  caseStatuses = caseStatuses;
  labels = APP_CONSTANTS.labels;
  roles = roles;
  form = inject(FormBuilder).nonNullable.group({
    search: String(this.route.queryParams['fir'] ?? ''),
    status: '',
    station: '',
    from: '',
    to: '',
    badge: '',
    action: '',
  });
  filter = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  auditActions = computed(() => [...new Set(this.s.audit().map((a) => a.action))].sort());
  countStatus(st: string) {
    return this.s.cases().filter((c) => c.status === st).length;
  }
  cases = computed(() => {
    const f = this.filter();
    return this.s
      .cases()
      .filter(
        (c) =>
          (!f.search || c.firNumber.toLowerCase().includes(f.search.toLowerCase())) &&
          (!f.station || c.policeStation.toLowerCase().includes(f.station.toLowerCase())) &&
          (!f.status || c.status === f.status) &&
          (!f.from || c.nextHearingDate === f.from),
      );
  });
  audit = computed(() => {
    const f = this.filter();
    return this.s
      .audit()
      .filter(
        (a) =>
          (!f.search ||
            [JSON.stringify(a), this.language.text(a.action), this.language.text(a.details)]
              .join(' ')
              .toLowerCase()
              .includes(f.search.toLowerCase())) &&
          (!f.badge ||
            [a.pisNumber, a.username].join().toLowerCase().includes(f.badge.toLowerCase())) &&
          (!f.action || a.action.includes(f.action.toUpperCase())) &&
          (!f.station ||
            [a.stationCode, a.district, this.language.text(a.district)]
              .join()
              .toLowerCase()
              .includes(f.station.toLowerCase())) &&
          (!f.from || Date.parse(a.timestamp) >= Date.parse(f.from + 'T00:00:00+05:30')) &&
          (!f.to || Date.parse(a.timestamp) < Date.parse(f.to + 'T00:00:00+05:30') + 86400000),
      );
  });
  async decision(r: ApprovalRequest, approve: boolean) {
    const v = await this.dialogs.ask(
      approve ? 'Approve request' : 'Reject request',
      [area('notes', 'Decision notes')],
      approve ? 'Approve' : 'Reject',
      r.requestType + ' • ' + r.justification,
    );
    if (v) {
      this.s.decide(r.id, approve, v.text('notes'));
      this.s.notify('Decision recorded');
    }
  }
  async access() {
    const v = await this.dialogs.ask(
      'Request restricted access',
      [field('id', 'Synthetic subject ID'), area('reason', 'Justification')],
      'Request access',
      'Use the subject ID on a synthetic referral. Access expires after one hour.',
    );
    if (!v) return;
    const c = this.s.db().subjects.find((x) => x.id === v.text('id').toUpperCase());
    if (c) this.s.request('CROSS_STATE_ACCESS', c, v.text('reason'));
    else this.s.notify('Invalid referral');
  }
  async editCase(c?: CaseFir) {
    const u = this.s.user(),
      j = u.jurisdiction;
    const v = await this.dialogs.ask(
      c ? 'Edit FIR' : 'Register FIR',
      [
        ...(!c
          ? [
              {
                ...field('id', 'FIR · PS/Year/Number'),
                pattern: /^[A-Z0-9-]+\/\d{4}\/\d+$/i,
                placeholder: 'SYN/2026/007',
              },
            ]
          : []),
        field('station', 'Police station', c?.policeStation ?? j.policeStationCode),
        field('district', 'District', c?.district ?? j.district),
        field('state', 'State', c?.state ?? j.state),
        { ...field('date', 'Registered', c?.registeredDate), type: 'date' },
        pick('status', 'Status', caseStatuses, c?.status ?? caseStatuses[0]),
        field('court', 'Court', c?.courtName),
        { ...field('next', 'Next hearing', c?.nextHearingDate), type: 'date' },
        pick(
          'io',
          'Investigating officer',
          this.s.officers().map((o) => ({ value: o.id, label: o.rank + ' · ' + o.name })),
          c?.investigatingOfficerId ?? u.id,
        ),
        ...legalFields(c?.sections[0]),
        multi(
          'links',
          'Accused subjects',
          subjectsOptions(this.s.subjects()),
          c?.accusedIds,
          false,
        ),
        area('summary', 'Summary', c?.summary),
      ],
      'Save FIR',
    );
    if (!v) return;
    const firNumber = c?.firNumber ?? v.text('id').toUpperCase();
    if (!c && this.s.db().cases.some((x) => x.firNumber === firNumber)) {
      this.s.notify('This FIR already exists');
      return;
    }
    const x: CaseFir = {
      firNumber,
      policeStation: v.text('station'),
      district: v.text('district'),
      state: v.text('state'),
      registeredDate: v.text('date'),
      nextHearingDate: v.text('next'),
      courtName: v.text('court'),
      investigatingOfficerId: v.text('io'),
      sections: [legal(v)],
      accusedIds: v.list('links'),
      summary: v.text('summary'),
      status: v.option('status', caseStatuses),
    };
    this.s.save('fir', 'FIR_UPDATE', firNumber, (d) => {
      const other =
        d.cases
          .find((a) => a.firNumber === firNumber)
          ?.accusedIds.filter((id) => !this.s.ids().includes(id)) ?? [];
      x.accusedIds.push(...other);
      d.cases = [x, ...d.cases.filter((a) => a.firNumber !== firNumber)];
      for (const subject of d.subjects) {
        subject.linkedFirNumbers = subject.linkedFirNumbers.filter((n) => n !== firNumber);
        if (x.accusedIds.includes(subject.id)) subject.linkedFirNumbers.push(firNumber);
      }
      const io = d.officers.find((o) => o.id === x.investigatingOfficerId);
      if (io?.role === 'io_si') io.assigned = [...new Set([...io.assigned, ...v.list('links')])];
    });
  }
  async posting(o: OfficerUser) {
    const j = o.jurisdiction,
      levels = ['National', 'State', 'Zone', 'District', 'Circle', 'Station', 'Cell'] as const;
    const v = await this.dialogs.ask(
      'Edit officer posting',
      [
        field('rank', 'Rank', o.rank),
        field('unit', 'Unit', o.unit),
        pick('role', 'Role', roles, o.role),
        pick('scope', 'Jurisdiction', levels, j.scopeLevel),
        field('state', 'State', j.state),
        field('zone', 'Zone', j.zone),
        field('district', 'District', j.district),
        field('circle', 'Sub-division', j.subDivision),
        field('station', 'Station code', j.policeStationCode),
        field('name', 'Station', j.policeStationName),
        multi('assigned', 'Assigned subjects', subjectsOptions(this.s.subjects()), o.assigned),
        check('active', 'Active posting', o.active),
        area('reason', 'Transfer reason'),
      ],
      'Save and revoke session',
    );
    if (!v) return;
    this.s.save(
      'post',
      'USER_ROLE_CHANGE',
      o.pisNumber,
      (d) => {
        const x = d.officers.find((x) => x.id === o.id)!;
        x.rank = v.text('rank');
        x.unit = v.text('unit');
        x.role = v.option('role', roles);
        x.active = v.bool('active');
        x.assigned = v.list('assigned');
        x.revision++;
        x.jurisdiction = {
          scopeLevel: v.option('scope', levels),
          state: v.text('state'),
          zone: v.text('zone'),
          district: v.text('district'),
          subDivision: v.text('circle'),
          policeStationCode: v.text('station'),
          policeStationName: v.text('name'),
        };
      },
      undefined,
      v.text('reason'),
    );
  }
  async revoke(o: OfficerUser) {
    const r = await this.dialogs.reason('Revoke session · ' + o.name, 'Revoke');
    if (r)
      this.s.save(
        'post',
        'USER_ROLE_CHANGE',
        'Revoke ' + o.pisNumber,
        (d) => d.officers.find((x) => x.id === o.id)!.revision++,
        undefined,
        r,
      );
  }
}
