import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Store } from '../core/store';
import { APP_CONSTANTS } from '../core/policy';
import { Icon, ThemeToggle } from '../shared/ui';
@Component({
  imports: [ReactiveFormsModule, Icon, ThemeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  s = inject(Store);
  cfg = APP_CONSTANTS;
  chosen = signal(-1);
  error = signal('');
  reveal = signal(false);
  busy = signal(false);
  otp = signal(false);
  extra = signal(false);
  options = [0, 2, 4, 5, 7, 8, 1, 3, 6];
  icons = [
    'shield-check',
    'landmark',
    'badge-check',
    'shield-half',
    'building-2',
    'user-round-search',
    'scan-line',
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
    this.otp.set(false);
    this.error.set('');
    this.form.patchValue({
      badge: this.s.db().officers[i].pisNumber,
      password: this.cfg.password,
      code: '',
    });
  }
  submit() {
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
