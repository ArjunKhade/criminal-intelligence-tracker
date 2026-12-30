import { Language, TranslatePipe } from '../core/language';
import { PoliceRole } from '../core/models';
import {
  ChangeDetectionStrategy as CD,
  Component,
  computed,
  Injectable,
  Pipe,
  PipeTransform,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
@Component({
  selector: 'i[ico]',
  host: { class: 'glyph' },
  changeDetection: CD.OnPush,
  template:
    '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><use [attr.href]="url+ico()"/></svg>',
})
export class Icon {
  ico = input.required<string>();
  url = 'icons.svg#';
}

// The portraits are decorative. The adjacent role or officer name supplies the accessible label.
const portraits: Record<PoliceRole, string> = {
  super_admin: '0% 0%',
  sp_cp_dcp: '50% 0%',
  sho_pi: '100% 0%',
  io_si: '0% 100%',
  constable_field: '50% 100%',
  auditor_viewer: '100% 100%',
};
@Component({
  selector: 'officer-avatar',
  changeDetection: CD.OnPush,
  host: { 'aria-hidden': 'true', '[style.background-position]': 'position()' },
  template: '',
  styles: `
    :host {
      display: block;
      flex: none;
      width: var(--portrait-size, 38px);
      aspect-ratio: 1;
      border-radius: 50%;
      background: #c6ddf4 url('/officers.jpg') no-repeat;
      background-size: 300% 200%;
      box-shadow:
        inset 0 0 0 1px #0e24431a,
        0 0 0 2px var(--portrait-ring, var(--surface));
    }
  `,
})
export class OfficerAvatar {
  role = input.required<PoliceRole>();
  position = computed(() => portraits[this.role()]);
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  dark = signal(
    localStorage.getItem('theme')
      ? localStorage.getItem('theme') === 'dark'
      : matchMedia('(prefers-color-scheme:dark)').matches,
  );

  constructor() {
    effect(() => {
      const t = this.dark() ? 'dark' : 'light';
      document.body.className = 'theme-' + t;
      document.documentElement.style.colorScheme = t;
      localStorage.setItem('theme', t);
    });
  }
}
@Component({
  selector: 'theme-toggle',
  imports: [TranslatePipe, Icon],
  changeDetection: CD.OnPush,
  template: `<button
    class="icon"
    [attr.aria-label]="'Toggle theme' | tr"
    [title]="'Toggle theme' | tr"
    (click)="t.dark.set(!t.dark())"
  >
    <i [ico]="t.dark() ? 'sun' : 'moon'"></i>
  </button>`,
})
export class ThemeToggle {
  t = inject(ThemeService);
}
@Pipe({ name: 'ago', pure: false })
export class TimeAgo implements PipeTransform {
  private language = inject(Language);
  transform(time: string, _minute?: number) {
    const n = Math.max(0, (Date.now() - Date.parse(time)) / 60000);
    if (this.language.hindi()) {
      if (n < 1) return 'अभी';
      if (n < 60) return Math.floor(n) + ' मिनट पहले';
      if (n < 1440) return Math.floor(n / 60) + ' घंटे पहले';
      return Math.floor(n / 1440) + ' दिन पहले';
    }
    return n < 1
      ? 'Just now'
      : n < 60
        ? Math.floor(n) + 'm ago'
        : n < 1440
          ? Math.floor(n / 60) + 'h ago'
          : Math.floor(n / 1440) + 'd ago';
  }
}
@Pipe({ name: 'ist', pure: false })
export class Ist implements PipeTransform {
  private language = inject(Language);
  private format = computed(
    () =>
      new Intl.DateTimeFormat(this.language.locale(), {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
  );
  transform(time: string) {
    return this.format().format(new Date(time));
  }
}
