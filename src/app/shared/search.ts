import { Language, TranslatePipe } from '../core/language';
import {
  Component,
  ChangeDetectionStrategy,
  inject,
  computed,
  signal,
  ElementRef,
} from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Store } from '../core/store';
import { Saved } from '../core/saved';
import { Icon } from './ui';
import { Action } from '../core/policy';
interface Hit {
  label: string;
  hint: string;
  icon: string;
  path: string;
  params?: Record<string, string>;
  terms?: string;
}
@Component({
  imports: [TranslatePipe, ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="searchbar">
      <i ico="search"></i>
      <input
        type="search"
        [attr.aria-label]="'Search workspace' | tr"
        [placeholder]="'Search subjects, FIRs and pages' | tr"
        role="combobox"
        aria-controls="hits"
        aria-expanded="true"
        [attr.aria-activedescendant]="items().length ? 'hit-' + index() : null"
        [formControl]="field"
        (input)="index.set(0)"
        (keydown)="key($event)"
      />
      <button class="icon" [attr.aria-label]="'Close search' | tr" (click)="ref.close()">
        <i ico="x"></i>
      </button>
    </div>
    <div class="results" id="hits" role="listbox" [attr.aria-label]="'Search results' | tr">
      @for (item of items(); track $index) {
        <div
          role="option"
          [id]="'hit-' + $index"
          [attr.aria-selected]="index() === $index"
          (click)="go(item)"
          (mouseenter)="index.set($index)"
        >
          <i [ico]="item.icon"></i
          ><span class="grow"
            ><strong>{{ item.label }}</strong
            ><small>{{ item.hint }}</small></span
          ><i ico="corner-down-left"></i>
        </div>
      } @empty {
        <p class="empty">{{ 'No matching records in this posting' | tr }}</p>
      }
    </div>
    <footer class="between">
      <small>{{ '↑ ↓ Navigate · Enter Open · Esc Close' | tr }}</small><small
        >{{ items().length }} {{ 'results' | tr }}</small
      >
    </footer>
  `,
  styles: `
    .searchbar,
    [role='option'] {
      display: flex;
      gap: 12px;
      align-items: center;
      padding: 12px 15px;
    }
    .searchbar {
      border-bottom: 1px solid var(--line);
      color: var(--blue);
    }
    input {
      border: 0;
      outline: none;
      padding-inline: 0;
      font-size: 15px;
    }
    .searchbar:focus-within {
      border-color: var(--blue);
    }
    .results {
      padding: 8px;
      max-height: min(52dvh, 430px);
      overflow: auto;
    }
    [role='option'] {
      cursor: pointer;
      border-radius: 9px;
      overflow-wrap: anywhere;
    }
    [role='option'] i {
      color: var(--muted);
    }
    [role='option'] i:last-child {
      visibility: hidden;
    }
    [aria-selected='true'] {
      background: var(--tint);
      color: var(--blue);
    }
    [aria-selected='true'] i:last-child {
      visibility: visible;
    }
    small {
      display: block;
    }
    footer {
      padding: 13px 18px;
      border-top: 1px solid var(--line);
    }
  `,
})
export class Search {
  private language = inject(Language);
  private nav = inject<[Action, string, string, string][]>(MAT_DIALOG_DATA);
  private router = inject(Router);
  private store = inject(Store);
  private saved = inject(Saved);
  private host = inject(ElementRef<HTMLElement>);
  ref = inject(MatDialogRef<Search>);
  field = new FormControl('', { nonNullable: true });
  query = toSignal(this.field.valueChanges, { initialValue: '' });
  index = signal(0);
  items = computed(() => {
    const words = this.query().toLowerCase().trim().split(/\s+/);
    const subjects: Hit[] = this.store.subjects().map((c) => ({
      label: c.alias,
      hint: c.fullName + ' · ' + c.id,
      terms: c.history[0].city + ' ' + this.language.text(c.history[0].city),
      path: '/criminals/' + c.id,
      icon: this.saved.has(c.id) ? 'bookmark-check' : 'user-round',
    }));
    const pages: Hit[] = this.nav
      .filter((n) => this.store.can(n[0]))
      .map(([path, label, icon, hi]) => ({
        path: '/' + path,
        label: this.language.text(label),
        icon,
        hint: this.language.text('Page'),
        terms: label + ' ' + hi,
      }));
    const cases: Hit[] = this.store.can('cases')
      ? this.store.cases().map((f) => ({
          label: f.firNumber,
          hint: this.language.text('FIR · ' + f.policeStation + ' · ' + f.district),
          terms: 'FIR ' + f.district,
          icon: 'folder-open',
          path: '/cases',
          params: { fir: f.firNumber },
        }))
      : [];
    return [
      ...subjects.filter((x) => x.icon === 'bookmark-check'),
      ...pages,
      ...subjects.filter((x) => x.icon !== 'bookmark-check'),
      ...cases,
    ].filter((item) => {
      const haystack = [item.label, item.hint, item.terms].join(' ').toLowerCase();
      return words.every((w) => haystack.includes(w));
    });
  });
  key(e: KeyboardEvent) {
    const length = this.items().length;
    if (!length) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      this.go(this.items()[this.index()]);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    this.index.set((this.index() + (e.key === 'ArrowDown' ? 1 : -1) + length) % length);
    this.host.nativeElement
      .querySelector('#hit-' + this.index())
      ?.scrollIntoView({ block: 'nearest' });
  }
  go(hit?: Hit) {
    if (!hit) return;
    this.ref.close();
    this.router.navigate([hit.path], { queryParams: hit.params });
  }
}
