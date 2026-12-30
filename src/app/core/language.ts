import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injectable,
  Pipe,
  PipeTransform,
  signal,
} from '@angular/core';
import { APP_CONSTANTS } from './policy';

type Translator = (text: string) => string;
const english: Translator = (text) => text;

@Injectable({ providedIn: 'root' })
export class Language {
  private readonly translator = signal<Translator>(english);
  readonly hindi = computed(() => this.translator() !== english);
  readonly locale = computed(() => (this.hindi() ? 'hi-IN' : 'en-IN'));

  async setHindi(enabled: boolean) {
    // Keep the translation catalog out of the initial English bundle.
    const translate = enabled ? (await import('./hindi')).translateHindi : english;
    this.translator.set(translate);
    document.documentElement.lang = enabled ? 'hi' : 'en';
    document.title = translate(APP_CONSTANTS.name) + ' | ' + translate('Indian Law Enforcement');
    localStorage.setItem('netra.language', this.locale());
  }

  text(value: unknown): string {
    return this.translator()(String(value ?? ''));
  }
}

// A static label must update when the language changes even if its input never changes.
@Pipe({ name: 'tr', pure: false })
export class TranslatePipe implements PipeTransform {
  private language = inject(Language);
  transform(value: unknown) {
    return this.language.text(value);
  }
}

@Component({
  selector: 'language-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button
    type="button"
    class="link"
    [attr.aria-label]="language.hindi() ? 'भाषा' : 'Language'"
    [title]="language.hindi() ? 'Switch to English' : 'हिन्दी में देखें'"
    (click)="language.setHindi(!language.hindi())"
  >
    <span [attr.lang]="language.hindi() ? 'en' : 'hi'">{{
      language.hindi() ? 'EN' : 'हिन्दी'
    }}</span>
  </button>`,
  styles: 'button.link { color: inherit; padding: 4px; font-weight: 600; }',
})
export class LanguageToggle {
  language = inject(Language);
}
