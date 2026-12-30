import { Language, TranslatePipe } from '../core/language';
import { Component, inject, Injectable, ChangeDetectionStrategy, signal } from '@angular/core';
import { FormControl, FormRecord, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { Icon } from './ui';
import { mask, sensitive } from '../core/policy';
type Value = string | boolean | number | string[];
export type Option = string | { value: string; label: string };
export interface Field {
  key: string;
  label: string;
  type?: 'number' | 'check' | 'multi' | 'area' | 'date' | 'color' | 'file' | 'heading' | 'select';
  options?: readonly Option[];
  value?: Value;
  optional?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp;
  hint?: string;
  wide?: boolean;
  when?: [string, string];
  placeholder?: string;
}
export const field = (key: string, label: string, value: Value = '', optional = false): Field => ({
  key,
  label,
  value,
  optional,
});
export const pick = (
  key: string,
  label: string,
  options: readonly Option[],
  value: Value = '',
  optional = false,
): Field => ({ key, label, options, value, optional, type: 'select' });
export const multi = (
  key: string,
  label: string,
  options: readonly Option[],
  value: string[] = [],
  optional = true,
): Field => ({ ...pick(key, label, options, value, optional), type: 'multi', wide: true });
export const check = (key: string, label: string, value = false): Field => ({
  ...field(key, label, value, true),
  type: 'check',
});
export const area = (key: string, label: string, value = '', optional = false): Field => ({
  ...field(key, label, value, optional),
  type: 'area',
  wide: true,
});
export const num = (
  key: string,
  label: string,
  value: number | string,
  min: number,
  max: number,
): Field => ({ ...field(key, label, value), type: 'number', min, max });
export const title = (label: string): Field => ({ key: '', label, type: 'heading' });
export class Values {
  constructor(
    private values: Record<string, Value | null>,
    public file?: File,
  ) {}
  text(k: string) {
    return mask(String(this.values[k] ?? '').trim());
  }
  number(k: string) {
    return Number(this.values[k]);
  }
  bool(k: string) {
    return !!this.values[k];
  }
  list(k: string) {
    const v = this.values[k];
    return Array.isArray(v)
      ? v
      : this.text(k)
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
  }
  option<T extends string>(k: string, choices: readonly T[]) {
    const v = choices.find((o) => o === this.text(k));
    if (!v) throw Error('Select a valid option');
    return v;
  }
}
interface Schema {
  heading: string;
  fields: Field[];
  submit: string;
  note?: string;
}
@Component({
  imports: [TranslatePipe, ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <form [formGroup]="form" (input)="error.set('')" (ngSubmit)="submit()">
    <header class="between">
      <h2>{{ d.heading | tr }}</h2>
      <button class="icon" type="button" [attr.aria-label]="'Close' | tr" (click)="ref.close()">
        <i ico="x"></i>
      </button>
    </header>
    <section>
      @if (d.note) {
        <p class="wide hint">{{ d.note | tr }}</p>
      }
      @for (f of d.fields; track $index) {
        @if (f.type === 'heading') {
          <h3 class="wide">{{ f.label | tr }}</h3>
        } @else if (show(f)) {
          <label [class.wide]="f.wide" [class.row]="f.type === 'check'">
            @if (f.type === 'check') {
              <input type="checkbox" [formControlName]="f.key" />
            }
            <span>{{ f.label | tr }}{{ f.optional || f.type === 'check' ? '' : ' *' }}</span>
            @switch (f.type) {
              @case ('select') {
                <select [formControlName]="f.key">
                  <option value="">{{ 'Select…' | tr }}</option>
                  @for (o of f.options; track $index) {
                    <option [value]="value(o)">{{ label(o) | tr }}</option>
                  }
                </select>
              }
              @case ('multi') {
                <div class="multi-box">
                  <div class="multi-bar">
                    <input
                      type="search"
                      [placeholder]="'Filter options…' | tr"
                      [attr.aria-label]="'Filter ' + f.label | tr"
                      (input)="setMultiQuery(f.key, $any($event.target).value)"
                    />
                    <span class="pill">{{ selectedCount(f.key) }} {{ 'selected' | tr }}</span>
                    @if (selectedCount(f.key)) {
                      <button type="button" class="link clear-multi" (click)="clearMulti(f.key)">
                        {{ 'Clear' | tr }}
                      </button>
                    }
                  </div>
                  <div class="multi-list" role="group" [attr.aria-label]="f.label | tr">
                    @for (o of filterOptions(f); track value(o)) {
                      <label class="multi-opt">
                        <input
                          type="checkbox"
                          [checked]="isMultiSelected(f.key, value(o))"
                          (change)="toggleMulti(f.key, value(o))"
                        />
                        <span>{{ label(o) | tr }}</span>
                      </label>
                    } @empty {
                      <small class="multi-empty">{{ 'No matching items' | tr }}</small>
                    }
                  </div>
                </div>
              }
              @case ('area') {
                <textarea rows="3" [formControlName]="f.key"></textarea>
              }
              @case ('check') {}
              @case ('file') {
                <input class="file-input" type="file" (change)="upload($event)" />
                <span class="file-picker"
                  ><span class="btn">{{ 'Choose file' | tr }}</span>
                  {{ file?.name || ('No file selected' | tr) }}</span
                >
              }
              @case ('number') {
                <input type="number" step="any" [formControlName]="f.key" />
              }
              @default {
                <input
                  [type]="f.type || 'text'"
                  [placeholder]="f.placeholder || '' | tr"
                  [formControlName]="f.key"
                  maxlength="240"
                />
              }
            }
            @if (f.hint) {
              <small>{{ f.hint | tr }}</small>
            }
            @if (form.controls[f.key].invalid && form.controls[f.key].touched) {
              <small class="danger">{{
                (f.min != null ? 'Enter ' + f.min + ' to ' + f.max : 'Check this field') | tr
              }}</small>
            }
          </label>
        }
      }
    </section>
    <footer class="row">
      @if (error()) {
        <span class="danger grow" role="alert">{{ error() | tr }}</span>
      }
      <button type="button" (click)="ref.close()">{{ 'Cancel' | tr }}</button><button
        type="submit"
        class="primary"
      >
        {{ d.submit | tr }}
      </button>
    </footer>
  </form>`,
  styles: `
    .file-input {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
    }
    .file-input:focus-visible + .file-picker {
      outline: 2px solid var(--blue);
    }
    .file-picker {
      cursor: pointer;
      overflow-wrap: anywhere;
    }
    form {
      display: flex;
      flex-direction: column;
      max-height: 88dvh;
    }
    header,
    footer {
      padding: 14px 22px;
    }
    header {
      border-bottom: 1px solid var(--line);
    }
    footer {
      justify-content: flex-end;
      border-top: 1px solid var(--line);
      font-size: 12px;
    }
    section {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      overflow: auto;
      padding: 20px 22px;
      align-items: start;
    }
    h3 {
      color: var(--blue);
    }
    label.row {
      align-self: center;
    }
    .multi-box {
      border: 1px solid var(--field);
      border-radius: 9px;
      background: var(--app);
      overflow: hidden;
    }
    .multi-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-bottom: 1px solid var(--line);
      background: var(--surface);
    }
    .multi-bar input {
      border: 0;
      min-height: 28px;
      padding: 4px 6px;
      font-size: 12px;
      background: transparent;
      flex: 1;
    }
    .clear-multi {
      font-size: 11px;
      min-height: 24px;
      padding: 2px 6px;
    }
    .multi-list {
      max-height: 148px;
      overflow: auto;
      display: grid;
      padding: 4px;
      gap: 2px;
    }
    .multi-opt {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 6px;
      font-weight: 500;
      font-size: 12px;
      cursor: pointer;
    }
    .multi-opt:hover {
      background: var(--tint);
    }
    .multi-empty {
      padding: 8px;
      text-align: center;
    }
    option {
      padding: 4px;
    }
    label:only-child {
      grid-column: 1/-1;
    }
    @media (max-width: 620px) {
      section {
        grid-template-columns: minmax(0, 1fr);
        padding: 16px;
      }
      header,
      footer {
        padding: 10px 16px;
      }
      h2 {
        font-size: 16px;
      }
      footer span {
        flex-basis: 100%;
      }
    }
  `,
})
export class FormDialog {
  private language = inject(Language);
  d = inject<Schema>(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<FormDialog, Values>);
  form = new FormRecord<FormControl<Value | null>>({});
  error = signal('');
  file?: File;
  // Keep each search separate from its form value so hidden options stay selected.
  private multiQueries = signal<Record<string, string>>({});
  constructor() {
    for (const f of this.d.fields) {
      if (!f.key) continue;
      const validators = f.optional ? [] : [Validators.required];
      if (f.min != null) validators.push(Validators.min(f.min));
      if (f.max != null) validators.push(Validators.max(f.max));
      if (f.pattern) validators.push(Validators.pattern(f.pattern));
      this.form.addControl(f.key, new FormControl<Value | null>(f.value ?? '', validators));
    }
  }
  value(o: Option) {
    return typeof o === 'string' ? o : o.value;
  }
  label(o: Option) {
    return typeof o === 'string' ? o : o.label;
  }
  setMultiQuery(key: string, q: string) {
    this.multiQueries.update((m) => ({ ...m, [key]: q.toLowerCase() }));
  }
  filterOptions(f: Field) {
    const q = (this.multiQueries()[f.key] ?? '').trim();
    const list = f.options ?? [];
    return q
      ? list.filter((o) =>
          [this.label(o), this.language.text(this.label(o))].join(' ').toLowerCase().includes(q),
        )
      : list;
  }
  selectedCount(key: string) {
    const val = this.form.controls[key]?.value;
    return Array.isArray(val) ? val.length : 0;
  }
  isMultiSelected(key: string, id: string) {
    const val = this.form.controls[key]?.value;
    return Array.isArray(val) && val.includes(id);
  }
  toggleMulti(key: string, id: string) {
    const ctrl = this.form.controls[key];
    const current = Array.isArray(ctrl.value) ? [...ctrl.value] : [];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    ctrl.setValue(next);
    ctrl.markAsTouched();
  }
  clearMulti(key: string) {
    this.form.controls[key].setValue([]);
    this.form.controls[key].markAsTouched();
  }
  show(f: Field) {
    return !f.when || this.form.controls[f.when[0]].value === f.when[1];
  }
  upload(e: Event) {
    this.file = (e.target as HTMLInputElement).files?.[0];
    this.form.controls['file'].setValue(this.file?.name ?? '');
  }
  submit() {
    const v = new Values(this.form.getRawValue(), this.file);
    for (const f of this.d.fields)
      if (f.key && this.show(f)) {
        const c = this.form.controls[f.key];
        if (!f.optional && typeof c.value === 'string' && !c.value.trim())
          c.setErrors({ required: true });
        if (f.key === 'auth' && sensitive(v.text('source')) && !v.text('auth'))
          c.setErrors({ required: true });
        if (c.invalid) {
          c.markAsTouched();
          this.error.set('Check ' + f.label);
          return;
        }
      }
    this.ref.close(v);
  }
}
@Injectable({ providedIn: 'root' })
export class Dialogs {
  private language = inject(Language);
  private dialog = inject(MatDialog);
  ask(heading: string, fields: Field[], submit = 'Save', note = '') {
    const ref = this.dialog.open<FormDialog, Schema, Values>(FormDialog, {
      data: { heading, fields, submit, note },
      width: fields.length > 2 ? '710px' : '470px',
      maxWidth: '95vw',
      maxHeight: '92dvh',
      ariaLabel: this.language.text(heading),
      autoFocus: 'dialog',
    });
    return firstValueFrom(ref.afterClosed());
  }
  async reason(heading: string, submit = 'Submit request', note = '') {
    return (await this.ask(heading, [area('reason', 'Justification')], submit, note))?.text(
      'reason',
    );
  }
}
