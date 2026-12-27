import { Component, ChangeDetectionStrategy, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Store, now, uid } from '../core/store';
import { Criminal, Evidence, fileTypes } from '../core/models';
import { Subjects } from '../core/subjects';
import { mask } from '../core/policy';
import { dwell } from '../core/geo.utils';
import { Icon, Ist, TimeAgo } from './ui';
import { Dialogs, area, check, field, pick } from './dialog';
@Component({
  selector: 'record-panel',
  imports: [RouterLink, ReactiveFormsModule, Icon, Ist, TimeAgo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './records.html',
  styles:
    '.item{display:grid;gap:7px}.hash{font:11px monospace;word-break:break-all;color:var(--muted)}.event{border-left:2px solid var(--blue);padding-left:12px}.entry{margin:12px 0;gap:9px}',
})
export class Records {
  subject = input.required<Criminal>();
  kind = input.required<string>();
  s = inject(Store);
  ops = inject(Subjects);
  dialog = inject(Dialogs);
  links = computed(() =>
    this.subject().knownAssociates.filter(
      (l) => l.isExternal || this.s.ids().includes(l.associateId),
    ),
  );
  diary = computed(() =>
    this.s
      .db()
      .diary.filter(
        (e) =>
          e.subjectId === this.subject().id &&
          (!e.isConfidential ||
            this.s.can('check') ||
            this.s.io() ||
            e.authorBadge === this.s.user().pisNumber),
      ),
  );
  vault = computed(() => this.s.db().evidence.filter((e) => e.subjectId === this.subject().id));
  note = inject(FormBuilder).nonNullable.group({
    content: ['', Validators.required],
    confidential: false,
    replaces: '',
    fir: '',
  });
  dwell = dwell;
  append() {
    const c = this.subject(),
      v = this.note.getRawValue(),
      u = this.s.user(),
      review = this.s.can('review');
    if (!v.content.trim()) return;
    this.s.save(
      review ? 'review' : 'diary',
      'CASE_DIARY_ADD',
      c.id,
      (d) =>
        d.diary.unshift({
          entryNumber: 'CD-' + d.diary.length,
          subjectId: c.id,
          content: mask(v.content),
          firNumber: v.fir,
          authorName: u.name,
          authorBadge: u.pisNumber,
          authorRank: u.rank,
          isConfidential: v.confidential,
          supervisorRemarks: review ? mask(v.content) : undefined,
          replacesEntryId: v.replaces,
          createdAt: now(),
          tags: [
            review
              ? 'Review'
              : this.s.analyst()
                ? 'Intel annex'
                : this.s.field()
                  ? 'Field note'
                  : 'Entry',
          ],
        }),
      c,
    );
    this.note.reset();
  }
  async hash(file: File) {
    const bytes = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('');
  }
  async upload() {
    const c = this.subject(),
      u = this.s.user();
    const v = await this.dialog.ask(
      'Add evidence',
      [
        { key: 'file', label: 'Synthetic file', type: 'file', wide: true },
        pick('type', 'File type', this.s.field() ? ['IMAGE', 'VIDEO'] : fileTypes, 'IMAGE'),
        field('memo', 'Seizure memo number'),
        field('locker', 'Malkhana locker', '', true),
        pick('fir', 'FIR', c.linkedFirNumbers, '', true),
        check('cert', 'BSA §63 certificate attached'),
        area('description', 'Description', '', true),
      ],
      'Hash and register',
      'Only metadata and the SHA-256 digest are retained. Use a fictional file.',
    );
    if (!v?.file) return;
    const file = v.file,
      hash = await this.hash(file),
      at = now();
    this.s.save(
      'upload',
      'EVIDENCE_UPLOAD',
      c.id + ' ' + hash,
      (d) =>
        d.evidence.unshift({
          id: uid(),
          subjectId: c.id,
          firNumber: v.text('fir'),
          fileName: mask(file.name),
          fileType: v.option('type', fileTypes),
          fileSize: file.size,
          mimeType: file.type || 'application/octet-stream',
          sha256Hash: hash,
          seizureMemoNo: v.text('memo'),
          malkhanaLockerId: v.text('locker'),
          bsaSection63CertAttached: v.bool('cert'),
          description: v.text('description'),
          uploadedAt: at,
          uploadedBy: u.pisNumber,
          tags: this.s.field() ? ['Draft'] : [],
          custodyChain: [
            {
              fromOfficer: u.pisNumber,
              toOfficer: u.pisNumber,
              timestamp: at,
              purpose: 'Collection',
              sealIntact: true,
            },
          ],
        }),
      c,
    );
  }
  async verify(e: Evidence) {
    const v = await this.dialog.ask(
      'Verify evidence',
      [{ key: 'file', type: 'file', label: 'Original file' }],
      'Verify SHA-256',
    );
    if (!v?.file) return;
    const match = (await this.hash(v.file)) === e.sha256Hash;
    this.s.log('EVIDENCE_VERIFY', e.id + ' ' + match);
    this.s.notify(match ? 'SHA-256 matches' : 'Integrity mismatch');
  }
  async handoff(e: Evidence) {
    const v = await this.dialog.ask(
      'Custody handoff',
      [
        field('to', 'Receiving badge'),
        field('purpose', 'Purpose'),
        check('seal', 'Seal intact', true),
      ],
      'Record handoff',
    );
    if (v)
      this.s.save(
        'upload',
        'CUSTODY_TRANSFER',
        e.id,
        (d) =>
          d.evidence
            .find((a) => a.id === e.id)!
            .custodyChain.push({
              fromOfficer: e.custodyChain.at(-1)!.toOfficer,
              toOfficer: v.text('to'),
              timestamp: now(),
              purpose: v.text('purpose'),
              sealIntact: v.bool('seal'),
            }),
        this.subject(),
      );
  }
  async purge(e: Evidence) {
    const r = await this.dialog.reason('Request evidence deletion');
    if (r) this.s.request('DELETE_EVIDENCE', this.subject(), r, e.id);
  }
}
