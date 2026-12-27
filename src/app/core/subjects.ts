import { inject, Injectable } from '@angular/core';
import { Store, now, uid } from './store';
import {
  AssociateLink,
  Criminal,
  SightingPoint,
  categories,
  classifications,
  codes,
  sources,
  statuses,
  threats,
  warrants,
  Section,
} from './models';
import {
  Dialogs,
  Field,
  Values,
  area,
  check,
  field,
  multi,
  num,
  pick,
  title,
} from '../shared/dialog';
import { sensitive } from './policy';
import { append } from './audit';
export const subjectsOptions = (list: Criminal[]) =>
  list.map((c) => ({
    value: c.id,
    label: c.alias + ' • ' + c.fullName + ' • ' + c.id + ' • ' + c.category + ' • ' + c.threatLevel,
  }));
export const legalFields = (s?: Section) => [
  pick('code', 'Act', codes, s?.code ?? 'BNS'),
  field('section', 'Section', s?.section),
  field('ipc', 'Legacy IPC', s?.legacyIpc, true),
  field('description', 'Section description', s?.description, true),
];
export const legal = (v: Values): Section => ({
  code: v.option('code', codes),
  section: v.text('section'),
  legacyIpc: v.text('ipc'),
  description: v.text('description'),
});
const plate = /^[A-Z]{2}-?\d{2}-?[A-Z]{1,3}-?\d{4}$/i;
const classes = ['CONFIRMED', 'PROBABLE', 'SUSPECTED'] as const;
@Injectable({ providedIn: 'root' })
export class Subjects {
  s = inject(Store);
  dialogs = inject(Dialogs);
  locationFields(p?: SightingPoint): Field[] {
    const options = this.s.analyst()
      ? sources.filter((s) => /IPDR|CDR/.test(s))
      : this.s.field()
        ? [sources[8]]
        : sources;
    return [
      field('city', 'City', p?.city),
      field('district', 'District', p?.district),
      field('state', 'State', p?.state ?? this.s.user().jurisdiction.state),
      num('lat', 'Latitude', p?.lat ?? '', -90, 90),
      num('lng', 'Longitude', p?.lng ?? '', -180, 180),
      pick('source', 'Source', options, options[0]),
      {
        ...field('auth', 'Legal authorization reference', '', true),
        hint: 'Required for CDR, IPDR or bank sources',
      },
      {
        ...field('vehicle', 'Vehicle plate', '', true),
        pattern: plate,
        placeholder: 'MH-04-XX-1234',
      },
      num('confidence', 'Confidence (%)', 85, 0, 100),
      area('activity', 'Activity'),
    ];
  }
  point(v: Values): SightingPoint {
    return {
      id: uid(),
      city: v.text('city'),
      state: v.text('state'),
      district: v.text('district'),
      lat: v.number('lat'),
      lng: v.number('lng'),
      timestamp: now(),
      activity: v.text('activity'),
      confidence: v.number('confidence'),
      source: v.option('source', sources),
      legalRefNumber: v.text('auth'),
      vehiclePlate: v.text('vehicle').toUpperCase(),
      loggedByBadge: this.s.user().pisNumber,
      policeStationCode: this.s.user().jurisdiction.policeStationCode,
    };
  }
  async sight(c: Criminal) {
    const v = await this.dialogs.ask(
      'Log next sighting',
      this.locationFields(c.history[0]),
      'Log sighting',
      c.alias + ' · Use fictional locations and references only.',
    );
    if (!v) return;
    const p = this.point(v);
    if (sensitive(p.source) && !p.legalRefNumber) return;
    this.s.save(
      'sight',
      'LOCATION_ADD',
      c.id + ' • ' + p.city,
      (d) => {
        const x = d.subjects.find((a) => a.id === c.id)!;
        x.history.unshift(p);
        x.lastSeen = p.timestamp;
        this.s.scan(d, x, p);
      },
      c,
    );
    this.s.notify('Sighting logged · ' + p.city);
  }
  async edit(c?: Criminal) {
    const s = this.s;
    if (c && s.analyst()) {
      const v = await this.dialogs.ask('Update intelligence', [
        field('tags', 'Tags', c.tags.join(', ')),
        area('mo', 'Intelligence', c.identification.modusOperandi.join(', ')),
      ]);
      if (v)
        s.save(
          'edit',
          'SUBJECT_UPDATE',
          c.id,
          (d) => {
            const a = d.subjects.find((x) => x.id === c.id)!;
            a.tags = v.list('tags');
            a.identification.modusOperandi = v.list('mo');
          },
          c,
        );
      return;
    }
    const profile = c?.identification,
      draft = !c && s.io();
    const firs = s.cases().map((f) => f.firNumber);
    const fields: Field[] = [
      title('Primary identification'),
      field('alias', 'Alias', c?.alias),
      field('fullName', 'Full name', c?.fullName),
      field('family', 'Father / spouse', c?.fatherOrSpouseName, true),
      pick('category', 'Category', categories, c?.category ?? categories[0]),
      pick('class', 'Classification', classifications, c?.classification ?? classifications[0]),
      pick('threat', 'Threat level', threats, c?.threatLevel ?? 'MEDIUM'),
      field('gang', 'Syndicate', c?.gangOrSyndicate, true),
      field('tags', 'Tags', c?.tags.join(', '), true),
      ...(!c
        ? [
            pick('status', 'Operational status', statuses.slice(0, 5), statuses[1]),
            pick(
              'warrant',
              'Warrant',
              warrants.filter((w) => w !== 'LOC Issued'),
              warrants[0],
            ),
          ]
        : []),
      ...(!c || s.can('post') || s.user().role === 'dgp_igp'
        ? [check('sealed', 'Sealed dossier', c?.isSealed)]
        : []),
      title('Legal references'),
      ...legalFields(c?.legalSections[0]),
      multi('fir', 'Linked FIRs', firs, c?.linkedFirNumbers),
      title('Identifiers · comma-separated'),
      field('marks', 'Marks', profile?.marks.join(', '), true),
      field('languages', 'Languages', profile?.languages.join(', '), true),
      {
        ...field('vehicles', 'Known vehicles', profile?.knownVehicles.join(', '), true),
        pattern: /^[A-Z]{2}-?\d{2}-?[A-Z]{1,3}-?\d{4}(,\s*[A-Z]{2}-?\d{2}-?[A-Z]{1,3}-?\d{4})*$/i,
      },
      {
        ...field('masked', 'Masked ID', profile?.maskedGovtId, true),
        pattern: /^XXXX-XXXX-\d{4}$/,
        placeholder: 'XXXX-XXXX-0000',
      },
      field('mo', 'Modus operandi', profile?.modusOperandi.join(', '), true),
      ...(!c
        ? [
            multi('links', 'Known associates', subjectsOptions(s.subjects())),
            title('Initial sighting'),
            ...this.locationFields(),
            area('note', 'Initial case note', '', !draft),
          ]
        : []),
    ];
    const v = await this.dialogs.ask(
      c ? 'Edit dossier' : 'Register subject',
      fields,
      draft ? 'Submit draft' : 'Save dossier',
      'Use synthetic data only. Update status and warrant from the dossier controls.',
    );
    if (!v) return;
    const generated = String(
      1 +
        Math.max(
          ...s.db().subjects.map((c) => Number(c.id.split('-').at(-1))),
          ...s
            .db()
            .requests.filter((r) => r.draft)
            .map((r) => Number(r.draft!.id.split('-').at(-1))),
        ),
    ).padStart(4, '0');
    const u = s.user(),
      id = c?.id ?? 'HS-SYN-' + generated,
      history = c?.history ?? [this.point(v)];
    const x: Criminal = {
      id,
      alias: v.text('alias').toUpperCase(),
      fullName: v.text('fullName'),
      fatherOrSpouseName: v.text('family'),
      category: v.option('category', categories),
      classification: v.option('class', classifications),
      threatLevel: v.option('threat', threats),
      gangOrSyndicate: v.text('gang'),
      tags: v.list('tags'),
      status: c?.status ?? v.option('status', statuses),
      warrantStatus: c?.warrantStatus ?? v.option('warrant', warrants),
      isSealed: c && !s.can('post') && u.role !== 'dgp_igp' ? c.isSealed : v.bool('sealed'),
      homeJurisdiction: c?.homeJurisdiction ?? { ...u.jurisdiction, scopeLevel: 'Station' },
      legalSections: [legal(v), ...(c?.legalSections.slice(1) ?? [])],
      linkedFirNumbers: v.list('fir'),
      identification: {
        marks: v.list('marks'),
        languages: v.list('languages'),
        knownVehicles: v.list('vehicles'),
        maskedGovtId: v.text('masked'),
        modusOperandi: v.list('mo'),
      },
      knownAssociates:
        c?.knownAssociates ??
        v
          .list('links')
          .map((associateId) => ({
            associateId,
            isExternal: false,
            alias: s.find(associateId)!.alias,
            role: 'Associate',
            classification: 'SUSPECTED',
            addedBy: u.pisNumber,
            addedAt: now(),
            bidirectional: false,
          })),
      history,
      lastSeen: history[0].timestamp,
    };
    if (draft) {
      s.request('NEW_SUBJECT_APPROVAL', x, v.text('note'));
      return;
    }
    s.save(
      c ? 'edit' : 'register',
      c ? 'SUBJECT_UPDATE' : 'SUBJECT_CREATE',
      id,
      (d) => {
        if (c) {
          d.subjects[d.subjects.findIndex((a) => a.id === id)] = x;
          for (const f of d.cases) {
            f.accusedIds = f.accusedIds.filter((i) => i !== id);
            if (x.linkedFirNumbers.includes(f.firNumber)) f.accusedIds.push(id);
          }
          for (const target of d.subjects)
            for (const l of target.knownAssociates) if (l.associateId === id) l.alias = x.alias;
        } else {
          s.insert(d, x, u.pisNumber);
          if (v.text('note'))
            d.diary.unshift({
              entryNumber: uid(),
              subjectId: id,
              content: v.text('note'),
              authorBadge: u.pisNumber,
              authorName: u.name,
              authorRank: u.rank,
              isConfidential: false,
              tags: ['Initial'],
              createdAt: now(),
            });
        }
      },
      c,
    );
    s.notify('Dossier saved · ' + id);
  }
  async link(c: Criminal) {
    const targets = this.s
      .subjects()
      .filter((a) => a.id !== c.id && !c.knownAssociates.some((l) => l.associateId === a.id));
    const ext = 'External / Unidentified',
      local = 'Registered subject';
    const v = await this.dialogs.ask(
      'Link gang associate',
      [
        pick('mode', 'Entity type', [local, ext], targets.length ? local : ext),
        {
          ...pick('target', 'Subject', subjectsOptions(targets)),
          wide: true,
          when: ['mode', local],
        },
        { ...field('alias', 'External codename'), when: ['mode', ext] },
        pick(
          'role',
          'Operational role',
          [
            'Kingpin / Handler',
            'Lieutenant / Deputy',
            'Financier / Hawala',
            'Arms / Logistics Courier',
            'Shooter / Enforcer',
            'Cyber / Mule Account Operator',
            'Safehouse Host / Fixer',
            'Surety / Bail Guarantor',
            'Family / Kin',
            'Informant (Masked)',
          ],
          'Kingpin / Handler',
        ),
        pick('class', 'Link classification', classes, 'SUSPECTED'),
        area('notes', 'Intelligence brief', '', true),
        { ...check('both', 'Bi-directional link', true), when: ['mode', local] },
      ],
      'Link associate',
    );
    if (!v) return;
    const external = v.text('mode') === ext,
      target = external ? undefined : this.s.find(v.text('target'));
    if (!external && !target) return;
    const link: AssociateLink = {
      associateId: target?.id ?? 'EXT-' + uid().slice(0, 6),
      alias:
        target?.alias ??
        (v.text('role').startsWith('Informant') ? 'MASKED' : v.text('alias').toUpperCase()),
      role: v.text('role'),
      classification: v.option('class', classes),
      addedBy: this.s.user().pisNumber,
      addedAt: now(),
      isExternal: external,
      bidirectional: !external && v.bool('both'),
      notes: v.text('notes'),
    };
    this.s.save(
      'link',
      'ASSOCIATE_ADD',
      c.id + ' • ' + link.associateId,
      (d) => {
        const x = d.subjects.find((a) => a.id === c.id)!;
        x.knownAssociates.push(link);
        if (link.bidirectional) {
          const y = d.subjects.find((a) => a.id === target!.id)!;
          y.knownAssociates = y.knownAssociates.filter((l) => l.associateId !== c.id);
          y.knownAssociates.push({ ...link, associateId: c.id, alias: c.alias });
        }
      },
      c,
    );
    this.s.notify('Associate linked');
  }
  unlink(c: Criminal, l: AssociateLink) {
    this.s.save(
      'link',
      'ASSOCIATE_REMOVE',
      c.id + ' • ' + l.associateId,
      (d) => {
        for (const x of d.subjects) {
          if (x.id === c.id)
            x.knownAssociates = x.knownAssociates.filter((a) => a.associateId !== l.associateId);
          if (l.bidirectional && x.id === l.associateId)
            x.knownAssociates = x.knownAssociates.filter((a) => a.associateId !== c.id);
        }
      },
      c,
    );
  }
  async status(c: Criminal) {
    const v = await this.dialogs.ask(
      'Operational status',
      [
        pick('status', 'Status', statuses, c.status),
        ...(!this.s.io()
          ? [
              pick(
                'warrant',
                'Warrant',
                warrants.filter((w) => w !== 'LOC Issued' || c.warrantStatus === w),
                c.warrantStatus,
              ),
            ]
          : []),
        area('reason', 'Justification'),
      ],
      'Submit',
    );
    if (!v) return;
    const status = v.option('status', statuses),
      reason = v.text('reason');
    if (status === statuses[5] || this.s.io()) {
      this.s.request(
        status === statuses[5] ? 'CLOSE_DOSSIER' : 'STATUS_OVERRIDE',
        c,
        reason,
        status,
      );
      return;
    }
    const warrantStatus = v.option('warrant', warrants);
    if (warrantStatus !== c.warrantStatus && c.warrantStatus === 'LOC Issued') {
      this.s.request('ISSUE_LOC', c, reason, 'None');
      return;
    }
    this.s.save(
      'status',
      'STATUS_CHANGE',
      c.id + ' ' + status,
      (d) =>
        Object.assign(
          d.subjects.find((a) => a.id === c.id)!,
          { status, warrantStatus },
        ),
      c,
      reason,
    );
  }
  async loc(c: Criminal) {
    const revoke = c.warrantStatus === 'LOC Issued',
      reason = await this.dialogs.reason(revoke ? 'Propose LOC revocation' : 'Propose LOC');
    if (reason) this.s.request('ISSUE_LOC', c, reason, revoke ? 'None' : 'LOC Issued');
  }
}
