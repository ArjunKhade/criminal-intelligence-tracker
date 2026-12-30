import { Language } from './language';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { delay, interval, of } from 'rxjs';
import { Database, seed } from './seed';
import { Action, APP_CONSTANTS, can, covers, mayCheck, visible } from './policy';
import {
  Alert,
  ApprovalRequest,
  AuditEntry,
  AuthSession,
  Criminal,
  OfficerUser,
  SightingPoint,
} from './models';
import { append, verified } from './audit';
import { breach } from './geo.utils';
export const uid = () => crypto.randomUUID() as string;
export const now = () => new Date().toISOString();
// Version the dataset and session together because the new role order reassigns officer IDs.
const key = 'netra.demo.v4';
function load(): Database {
  return JSON.parse(localStorage.getItem(key) ?? 'null') ?? seed();
}
@Injectable({ providedIn: 'root' })
export class Store {
  private language = inject(Language);
  private router = inject(Router);
  private snack = inject(MatSnackBar);
  private data = signal(load());
  readonly db = this.data.asReadonly();
  session = signal<AuthSession | null>(JSON.parse(sessionStorage.getItem(key) ?? 'null'));
  user = computed(() => this.db().officers.find((o) => o.id === this.session()?.userId)!);
  valid = computed(() => this.user()?.active && this.user()?.revision === this.session()?.revision);
  filter = signal('');
  feedPaused = signal(false);
  unlocked = signal<string[]>([]);
  field = computed(() => this.user()?.role === 'constable_field');
  io = computed(() => this.user()?.role === 'io_si');
  base = computed(
    () =>
      this.db().subjects.filter(
        (c) => this.valid() && (visible(this.user(), c) || this.granted(c)),
      ),
    { equal: (a, b) => a.length === b.length && a.every((v, i) => v === b[i]) },
  );
  roster = computed(() =>
    this.base().filter((c) => !this.filter() || c.homeJurisdiction.district === this.filter()),
  );
  subjects = computed(() => this.roster().filter((c) => this.open(c)), {
    equal: (a, b) => a.length === b.length && a.every((v, i) => v === b[i]),
  });
  ids = computed(() => this.subjects().map((c) => c.id));
  alerts = computed(() =>
    this.db().alerts.filter(
      (a) =>
        this.ids().includes(a.subjectId) ||
        (a.type === 'SEALED_ACCESS' &&
          this.can('check') &&
          covers(this.user().jurisdiction, a.jurisdiction)),
    ),
  );
  unread = computed(() => this.alerts().filter((a) => !a.read));
  requests = computed(() =>
    this.db().requests.filter(
      (r) =>
        this.valid() &&
        (r.requestedBy === this.user().pisNumber ||
          ((this.can('check') || this.user().role === 'auditor_viewer') &&
            covers(this.user().jurisdiction, r.jurisdiction))),
    ),
  );
  pending = computed(() => this.requests().filter((r) => r.status === 'PENDING'));
  officers = computed(() =>
    this.db().officers.filter(
      (o) => this.valid() && covers(this.user().jurisdiction, o.jurisdiction),
    ),
  );
  fences = computed(() =>
    this.db().fences.filter(
      (g) =>
        this.valid() &&
        covers(this.user().jurisdiction, g.jurisdiction) &&
        (!this.filter() || this.filter() === g.jurisdiction.district) &&
        (!g.assignedSubjectIds?.length ||
          g.assignedSubjectIds.some((id) => this.ids().includes(id))),
    ),
  );
  cases = computed(() =>
    this.db()
      .cases.filter((f) => f.accusedIds.some((id) => this.ids().includes(id)))
      .map((f) => ({ ...f, accusedIds: f.accusedIds.filter((id) => this.ids().includes(id)) })),
  );
  audit = computed(() =>
    this.db()
      .audit.filter(
        (a) =>
          this.can('audit-log') &&
          covers(this.user().jurisdiction, { ...a, scopeLevel: 'Station' }),
      )
      .reverse(),
  );
  integrity = computed(() => verified(this.db().audit));
  private last = Number(sessionStorage.getItem('activity') || Date.now());
  private warned = false;
  constructor() {
    window.addEventListener('storage', (e) => {
      if (e.key === key) {
        this.data.set(load());
        if (this.session() && !this.valid()) this.logout('Posting or session revoked');
      }
    });
    for (const type of ['pointerdown', 'keydown', 'scroll'])
      window.addEventListener(
        type,
        () => {
          if (this.session()) this.touch();
        },
        { passive: true },
      );
    interval(1000).subscribe(() => {
      if (!this.session()) return;
      if (Date.now() >= this.nextExpiry) {
        this.nextExpiry = Infinity;
        this.accessClock.update((n) => n + 1);
      }
      const age = Date.now() - this.last;
      if (age >= 600000) this.logout('Inactivity timeout');
      else if (age >= 540000 && !this.warned) {
        this.warned = true;
        this.snack
          .open(
            this.language.text('Session ends in one minute'),
            this.language.text('Stay Active'),
            {
              duration: 60000,
              verticalPosition: 'top',
            },
          )
          .onAction()
          .subscribe(() => this.touch());
      }
    });
    let i = 0;
    interval(22000).subscribe(() => {
      if (this.feedPaused() || !this.valid()) return;
      const list = this.subjects();
      if (!list.length) return;
      const c = list[i++ % list.length];
      this.commit((d) =>
        this.pushAlert(
          d,
          c,
          'SIGHTING',
          'Demo feed • ' + c.history[0].city,
          i % 3 ? 'INFO' : 'WARNING',
        ),
      );
    });
  }
  touch() {
    if (this.warned) this.snack.dismiss();
    this.warned = false;
    this.last = Date.now();
    sessionStorage.setItem('activity', String(this.last));
  }
  notify(message: string) {
    this.snack.open(this.language.text(message), this.language.text('OK'), {
      duration: 3300,
      verticalPosition: 'top',
    });
  }
  authenticate(pis: string, password: string) {
    return of(
      this.db().officers.find(
        (u) =>
          u.active &&
          u.pisNumber === pis.trim().toUpperCase() &&
          password === APP_CONSTANTS.password,
      ),
    ).pipe(delay(220));
  }
  login(u: OfficerUser, mfaVerified: boolean) {
    const s = { userId: u.id, revision: u.revision, token: uid(), lastLogin: now(), mfaVerified };
    this.touch();
    this.session.set(s);
    sessionStorage.setItem(key, JSON.stringify(s));
    this.commit((d) => {
      d.officers.find((o) => o.id === u.id)!.lastLogin = s.lastLogin;
      append(d.audit, u, 'LOGIN', 'Demo terminal');
      if (mfaVerified) append(d.audit, u, 'MFA_VERIFY', 'Demo OTP');
    });
    this.router.navigateByUrl('/dashboard');
  }
  logout(reason = 'Signed out') {
    if (this.user()) this.log('LOGOUT', reason);
    this.filter.set('');
    this.feedPaused.set(false);
    this.unlocked.set([]);
    this.session.set(null);
    sessionStorage.removeItem(key);
    this.snack.dismiss();
    this.router.navigateByUrl('/login');
  }
  can(a: Action, c?: Criminal) {
    if (!this.valid() || !can(this.user(), a)) return false;
    if (!c) return true;
    if (!this.ids().includes(c.id)) return false;
    if (
      this.granted(c) &&
      !this.unlocked().includes(c.id) &&
      (!visible(this.user(), c) || c.isSealed)
    )
      return ['map', 'criminals'].includes(a);
    if (this.io() && !this.user().assigned.includes(c.id) && !['map', 'criminals'].includes(a))
      return false;
    return visible(this.user(), c) || ['map', 'criminals'].includes(a);
  }
  private accessClock = signal(0);
  private nextExpiry = Infinity;
  granted(c: Criminal) {
    this.accessClock();
    return this.db().requests.some((r) => {
      if (
        r.subjectId !== c.id ||
        r.requestType !== 'CROSS_STATE_ACCESS' ||
        r.requestedBy !== this.user().pisNumber ||
        r.status !== 'APPROVED' ||
        !r.decidedAt
      )
        return false;
      const expiry = Date.parse(r.decidedAt) + 3600000;
      if (expiry <= Date.now()) return false;
      this.nextExpiry = Math.min(this.nextExpiry, expiry);
      return true;
    });
  }
  open(c: Criminal) {
    return (
      ((!c.isSealed && visible(this.user(), c)) ||
        this.unlocked().includes(c.id) ||
        this.granted(c)) &&
      (!this.io() || this.user().assigned.includes(c.id) || this.granted(c))
    );
  }
  find(id: string) {
    return this.subjects().find((c) => c.id === id);
  }
  commit(change: (db: Database) => void) {
    const previous = this.db(),
      d = structuredClone(previous);
    change(d);
    const shared = { ...d };
    for (const k of Object.keys(d) as (keyof Database)[]) {
      if (JSON.stringify(d[k]) === JSON.stringify(previous[k]))
        Object.assign(shared, { [k]: previous[k] });
    }
    localStorage.setItem(key, JSON.stringify(shared));
    this.data.set(shared);
  }
  log(action: AuditEntry['action'], details: string, reason?: string) {
    this.commit((d) => append(d.audit, this.user(), action, details, reason));
  }
  save(
    action: Action,
    event: AuditEntry['action'],
    details: string,
    change: (db: Database) => void,
    c?: Criminal,
    reason?: string,
  ) {
    if (!this.can(action, c)) throw Error('Outside current posting or assignment');
    this.commit((d) => {
      change(d);
      append(d.audit, this.user(), event, details, reason);
    });
  }
  pushAlert(
    d: Database,
    c: Criminal,
    type: Alert['type'],
    message: string,
    severity: Alert['severity'],
  ) {
    d.alerts.unshift({
      id: uid(),
      subjectAlias: c.alias,
      subjectId: c.id,
      jurisdiction: c.homeJurisdiction,
      type,
      message,
      severity,
      timestamp: now(),
      read: false,
    });
  }
  read(id?: string, dispatch = false, selection?: string[]) {
    // An omitted selection includes all matching alerts. An empty filtered view acknowledges none.
    const list = this.alerts()
      .filter((a) => (!id || a.id === id) && (!selection || selection.includes(a.id)))
      .map((a) => a.id);
    this.commit((d) => {
      for (const a of d.alerts)
        if (list.includes(a.id)) {
          a.read = true;
          a.acknowledgedBy = this.user().pisNumber;
          if (dispatch && this.can('sight')) {
            a.dispatchedToPcr = true;
            append(d.audit, this.user(), 'DISPATCH', a.id);
          }
        }
    });
  }
  scan(d: Database, c: Criminal, p: SightingPoint) {
    this.pushAlert(
      d,
      c,
      p.source === 'ANPR' ? 'ANPR_MATCH' : 'SIGHTING',
      p.source + ' • ' + p.city,
      'INFO',
    );
    for (const g of d.fences)
      if (breach(p, g, c.id))
        this.pushAlert(
          d,
          c,
          g.zoneType === 'Bail Restriction' ? 'BAIL_VIOLATION' : 'GEOFENCE_BREACH',
          g.name + ' • entry detected',
          'CRITICAL',
        );
  }
  access(c: Criminal, reason: string) {
    if (!this.can('access') || !reason.trim()) return false;
    if (visible(this.user(), c) && this.io() && !this.user().assigned.includes(c.id)) {
      this.request('CROSS_STATE_ACCESS', c, reason);
      return false;
    }
    if (!['super_admin', 'sp_cp_dcp'].includes(this.user().role) || !visible(this.user(), c)) {
      this.request('CROSS_STATE_ACCESS', c, reason);
      return false;
    }
    this.unlocked.update((ids) => [...ids, c.id]);
    this.commit((d) => {
      append(d.audit, this.user(), 'SEALED_BREAK_GLASS', c.id, reason);
      this.pushAlert(
        d,
        c,
        'SEALED_ACCESS',
        'Restricted access • ' + this.user().pisNumber,
        'WARNING',
      );
    });
    return true;
  }
  request(type: ApprovalRequest['requestType'], c: Criminal, reason: string, value?: string) {
    const rights: Record<ApprovalRequest['requestType'], Action> = {
      ISSUE_LOC: 'loc',
      CLOSE_DOSSIER: 'status',
      DELETE_EVIDENCE: 'purge',
      STATUS_OVERRIDE: 'status',
      NEW_SUBJECT_APPROVAL: 'register',
      CROSS_STATE_ACCESS: 'access',
      GEOFENCE_CHANGE: 'check',
    };
    if (!reason.trim()) throw Error('Justification required');
    const approverRole =
      type === 'ISSUE_LOC' ||
      type === 'DELETE_EVIDENCE' ||
      type === 'CROSS_STATE_ACCESS' ||
      type === 'CLOSE_DOSSIER' ||
      type === 'GEOFENCE_CHANGE'
        ? 'sp_cp_dcp'
        : 'sho_pi';
    this.save(
      rights[type],
      type === 'DELETE_EVIDENCE' ? 'EVIDENCE_DELETE_REQ' : 'REQUEST',
      type + ' ' + c.id,
      (d) => {
        d.requests.unshift({
          id: uid(),
          requestType: type,
          subjectId: c.id,
          requestedBy: this.user().pisNumber,
          approverRole,
          status: 'PENDING',
          justification: reason,
          createdAt: now(),
          jurisdiction: c.homeJurisdiction,
          draft: type === 'NEW_SUBJECT_APPROVAL' ? c : undefined,
          value,
        });
        if (type === 'CROSS_STATE_ACCESS')
          this.pushAlert(
            d,
            c,
            'SEALED_ACCESS',
            'Access requested • ' + this.user().pisNumber,
            'WARNING',
          );
      },
      ['CROSS_STATE_ACCESS', 'NEW_SUBJECT_APPROVAL'].includes(type) ? undefined : c,
      reason,
    );
    this.notify('Sent for independent review');
  }
  decide(id: string, approve: boolean, notes: string) {
    this.save(
      'check',
      'APPROVAL_DECISION',
      id + ' ' + (approve ? 'approved' : 'rejected'),
      (d) => {
        const r = d.requests.find((x) => x.id === id);
        if (!r || !mayCheck(this.user(), r) || !notes.trim())
          throw Error('An independent authorized reviewer and notes are required');
        r.status = approve ? 'APPROVED' : 'REJECTED';
        r.decidedAt = now();
        r.decidedBy = this.user().pisNumber;
        r.decisionNotes = notes;
        if (!approve) return;
        const c = d.subjects.find((s) => s.id === r.subjectId)!;
        switch (r.requestType) {
          case 'NEW_SUBJECT_APPROVAL': {
            this.insert(d, structuredClone(r.draft!), r.requestedBy);
            const o = d.officers.find((x) => x.pisNumber === r.requestedBy)!;
            d.diary.unshift({
              entryNumber: uid(),
              subjectId: r.subjectId!,
              content: r.justification,
              authorBadge: o.pisNumber,
              authorName: o.name,
              authorRank: o.rank,
              isConfidential: false,
              tags: ['Initial'],
              createdAt: r.createdAt,
            });
            append(d.audit, this.user(), 'SUBJECT_CREATE', r.subjectId!);
            break;
          }
          case 'DELETE_EVIDENCE':
            d.evidence = d.evidence.filter((e) => e.id !== r.value || e.subjectId !== c.id);
            append(d.audit, this.user(), 'EVIDENCE_DELETE_APPROVED', r.value!);
            break;
          case 'ISSUE_LOC':
            c.warrantStatus = r.value === 'None' ? 'None' : 'LOC Issued';
            break;
          case 'STATUS_OVERRIDE':
          case 'CLOSE_DOSSIER':
            c.status = r.value as Criminal['status'];
            break;
          case 'GEOFENCE_CHANGE': {
            const g = d.fences.find((f) => f.id === r.value);
            if (g) g.active = !g.active;
            break;
          }
          case 'CROSS_STATE_ACCESS':
            this.pushAlert(d, c, 'SEALED_ACCESS', 'One-hour read access approved', 'WARNING');
            break;
        }
      },
      undefined,
      notes,
    );
  }
  insert(d: Database, c: Criminal, badge: string) {
    d.subjects.push(c);
    const o = d.officers.find((o) => o.pisNumber === badge);
    o?.assigned.push(c.id);
    for (const f of d.cases) if (c.linkedFirNumbers.includes(f.firNumber)) f.accusedIds.push(c.id);
    this.scan(d, c, c.history[0]);
  }
}
