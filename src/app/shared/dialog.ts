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
  imports: [ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <form [formGroup]="form" (input)="error.set('')" (ngSubmit)="submit()">
    <header class="between">
      <h2>{{ d.heading }}</h2>
      <button class="icon" type="button" aria-label="Close" (click)="ref.close()">
        <i ico="x"></i>
      </button>
    </header>
    <section>
      @if (d.note) {
        <p class="wide hint">{{ d.note }}</p>
      }
      @for (f of d.fields; track $index) {
        @if (f.type === 'heading') {
          <h3 class="wide">{{ f.label }}</h3>
        } @else if (show(f)) {
          <label [class.wide]="f.wide" [class.row]="f.type === 'check'">
            @if (f.type === 'check') {
              <input type="checkbox" [formControlName]="f.key" />
            }
            <span>{{ f.label }}{{ f.optional || f.type === 'check' ? '' : ' *' }}</span>
            @switch (f.type) {
              @case ('select') {
                <select [formControlName]="f.key">
                  <option value="">Select…</option>
                  @for (o of f.options; track $index) {
                    <option [value]="value(o)">{{ label(o) }}</option>
                  }
                </select>
              }
              @case ('multi') {
                <select multiple [formControlName]="f.key" size="4">
                  @for (o of f.options; track $index) {
                    <option [value]="value(o)">{{ label(o) }}</option>
                  }
                </select>
              }
              @case ('area') {
                <textarea rows="3" [formControlName]="f.key"></textarea>
              }
              @case ('check') {}
              @case ('file') {
                <input type="file" (change)="upload($event)" />
              }
              @case ('number') {
                <input type="number" step="any" [formControlName]="f.key" />
              }
              @default {
                <input
                  [type]="f.type || 'text'"
                  [placeholder]="f.placeholder || ''"
                  [formControlName]="f.key"
                  maxlength="240"
                />
              }
            }
            @if (f.hint) {
              <small>{{ f.hint }}</small>
            }
            @if (form.controls[f.key].invalid && form.controls[f.key].touched) {
              <small class="danger">{{
                f.min != null ? 'Enter ' + f.min + ' to ' + f.max : 'Check this field'
              }}</small>
            }
          </label>
        }
      }
    </section>
    <footer class="row">
      @if (error()) {
        <span class="danger grow" role="alert">{{ error() }}</span>
      }
      <button type="button" (click)="ref.close()">Cancel</button
      ><button type="submit" class="primary">{{ d.submit }}</button>
    </footer>
  </form>`,
  styles: `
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
    select[multiple] {
      min-height: 87px;
      padding: 4px;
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
  d = inject<Schema>(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<FormDialog, Values>);
  form = new FormRecord<FormControl<Value | null>>({});
  error = signal('');
  file?: File;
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
  private dialog = inject(MatDialog);
  ask(heading: string, fields: Field[], submit = 'Save', note = '') {
    const ref = this.dialog.open<FormDialog, Schema, Values>(FormDialog, {
      data: { heading, fields, submit, note },
      width: fields.length > 2 ? '710px' : '470px',
      maxWidth: '95vw',
      maxHeight: '92dvh',
      ariaLabel: heading,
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
