import { TranslatePipe, LanguageToggle } from '../core/language';
import { ChangeDetectionStrategy, Component, inject, signal, computed } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Store } from '../core/store';
import { roles } from '../core/models';
import { APP_CONSTANTS } from '../core/policy';
import { Icon, ThemeToggle, ThemeService } from '../shared/ui';
@Component({
  imports: [TranslatePipe, LanguageToggle, ReactiveFormsModule, Icon, ThemeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  s = inject(Store);
  cfg = APP_CONSTANTS;
  theme = inject(ThemeService);
  officer = computed(() => this.s.db().officers[this.chosen()]);
  roleIndex(i: number) {
    return roles.indexOf(this.s.db().officers[i].role);
  }
  scope = computed(() => {
    const o = this.officer();
    if (!o) return '';
    const j = o.jurisdiction;
    const location = {
      National: 'All India',
      State: j.state,
      Zone: j.zone,
      District: j.district,
      Circle: j.subDivision,
      Station: j.policeStationCode,
      Cell: j.state,
    }[j.scopeLevel];
    return [location, o.unit].filter(Boolean).join(' · ');
  });
  chosen = signal(-1);
  error = signal('');
  reveal = signal(false);
  busy = signal(false);
  otp = signal(false);
  options = [0, 1, 2, 3, 4, 5];
  icons = [
    'shield-check',
    'badge-check',
    'building-2',
    'user-round-search',
    'user-round',
    'clipboard-check',
  ];
  form = inject(FormBuilder).nonNullable.group({
    badge: ['', Validators.required],
    password: ['', Validators.required],
    verify: false,
    code: '',
  });
  fill(i: number) {
    this.chosen.set(i);
    this.reveal.set(false);
    this.otp.set(false);
    this.error.set('');
    this.form.patchValue({
      badge: this.s.db().officers[i].pisNumber,
      password: this.cfg.password,
      code: '',
    });
  }
  submit() {
    if (this.busy()) return;
    const v = this.form.getRawValue();
    if (this.form.invalid) {
      this.error.set('Enter your badge ID and password.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.s.authenticate(v.badge, v.password).subscribe((u) => {
      this.busy.set(false);
      if (!u) this.error.set('Invalid credentials or suspended posting.');
      else if (v.verify && !this.otp()) this.otp.set(true);
      else if (v.verify && v.code !== '123456') this.error.set('Enter the six-digit demo code.');
      else this.s.login(u, v.verify);
    });
  }
}
