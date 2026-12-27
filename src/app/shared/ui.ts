import {
  ChangeDetectionStrategy as CD,
  Component,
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
@Injectable({ providedIn: 'root' })
export class ThemeService {
  dark = signal(
    localStorage.getItem('theme')
      ? localStorage.getItem('theme') === 'dark'
      : matchMedia('(prefers-color-scheme:dark)').matches,
  );
  hindi = signal(false);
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
  imports: [Icon],
  changeDetection: CD.OnPush,
  template: `<button
    class="icon"
    aria-label="Toggle theme"
    title="Toggle theme"
    (click)="t.dark.set(!t.dark())"
  >
    <i [ico]="t.dark() ? 'sun' : 'moon'"></i>
  </button>`,
})
export class ThemeToggle {
  t = inject(ThemeService);
}
@Pipe({ name: 'ago' })
export class TimeAgo implements PipeTransform {
  transform(time: string) {
    const n = Math.max(0, (Date.now() - Date.parse(time)) / 60000);
    return n < 1
      ? 'Just now'
      : n < 60
        ? Math.floor(n) + 'm ago'
        : n < 1440
          ? Math.floor(n / 60) + 'h ago'
          : Math.floor(n / 1440) + 'd ago';
  }
}
@Pipe({ name: 'ist' })
export class Ist implements PipeTransform {
  transform(time: string) {
    return new Date(time).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
}
