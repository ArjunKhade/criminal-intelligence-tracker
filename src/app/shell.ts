import { TranslatePipe, LanguageToggle, Language } from './core/language';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbar } from '@angular/material/toolbar';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialog } from '@angular/material/dialog';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, timer } from 'rxjs';
import { Action, APP_CONSTANTS } from './core/policy';
import { Store } from './core/store';
import { Icon, OfficerAvatar, ThemeToggle } from './shared/ui';
import { Alerts } from './shared/alerts';
const nav: [Action, string, string, string][] = [
  ['dashboard', 'Dashboard', 'layout-dashboard', 'डैशबोर्ड'],
  ['criminals', 'Subject registry', 'users-round', 'रजिस्टर'],
  ['sightings', 'Sighting review', 'calendar-days', 'लोकेशन समीक्षा'],
  ['map', 'Tactical map', 'map', 'नक्शा'],
  ['alerts', 'Alerts center', 'siren', 'अलर्ट केंद्र'],
  ['analytics', 'Intelligence', 'chart-no-axes-combined', 'विश्लेषण'],
  ['geofences', 'Geofences', 'radar', 'परिधि'],
  ['cases', 'FIR & cases', 'folder-open', 'प्रकरण'],
  ['approvals', 'Approvals', 'clipboard-check', 'अनुमोदन'],
  ['audit-log', 'Audit log', 'scroll-text', 'लेखा परीक्षा'],
  ['admin/users', 'Officers', 'user-round-cog', 'अधिकारी'],
];
@Component({
  imports: [
    TranslatePipe,
    LanguageToggle,
    MatSidenavModule,
    MatToolbar,
    MatMenuModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    Icon,
    OfficerAvatar,
    Alerts,
    ThemeToggle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:keydown)': 'hotkey($event)' },
  template: ` @if (s.valid()) {
    <mat-sidenav-container>
      <mat-sidenav #drawer [mode]="mobile() ? 'over' : 'side'" [opened]="!mobile()">
        <div class="nav">
          <div class="brand">
            <img src="mark.svg" alt="" /><span>{{ cfg.shortName }}</span>
          </div>
          @for (item of links(); track item[0]) {
            @if (
              item[0] === 'dashboard' ||
              item[0] === 'approvals' ||
              (item[0] === 'audit-log' && !s.can('approvals'))
            ) {
              <small>{{ (item[0] === 'dashboard' ? 'OPERATIONS' : 'GOVERNANCE') | tr }}</small>
            }
            <a
              [routerLink]="'/' + item[0]"
              routerLinkActive="current"
              (click)="mobile() && drawer.close()"
              ><i [ico]="item[2]"></i>{{ item[1] | tr }}
              @if (item[0] === 'approvals' && s.pending().length) {
                <span>{{ s.pending().length }}</span>
              }
              @if (item[0] === 'alerts' && s.unread().length) {
                <span class="badge-alert">{{ s.unread().length }}</span>
              }
            </a>
          }
          <div class="posting">
            <officer-avatar [role]="u().role" />
            <div>
              <strong>{{ u().name }}</strong>
              <div class="mono">{{ u().rank | tr }} · {{ u().pisNumber }}</div>
              {{ u().jurisdiction.scopeLevel | tr }} · {{ scope() | tr }}
            </div>
          </div>
        </div></mat-sidenav
      >
      <mat-sidenav-content>
        <mat-toolbar class="no-print"
          ><button [attr.aria-label]="'Menu' | tr" class="icon" (click)="drawer.toggle()">
            <i ico="menu"></i>
          </button>
          <h3 class="grow">{{ page() | tr }}</h3>
          <button
            class="quick"
            [attr.aria-label]="'Search workspace' | tr"
            [title]="'Search workspace (Ctrl+K)' | tr"
            (click)="search()"
          >
            <i ico="search"></i><span>{{ 'Search' | tr }}</span
            ><kbd>Ctrl K</kbd>
          </button>
          <small class="mono desktop">{{ clock() }} {{ 'IST' | tr }}</small>
          <span class="pill WARNING desktop">{{ 'RESTRICTED' | tr }}</span>
          <language-toggle />
          <theme-toggle />
          <button
            class="icon bell"
            [attr.aria-label]="'Alerts' | tr"
            [matMenuTriggerFor]="notifications"
          >
            <i ico="bell"></i>
            @if (s.unread().length) {
              <b>{{ s.unread().length }}</b>
            }
          </button>
          <button
            class="avatar"
            [attr.aria-label]="'Officer profile' | tr"
            [matMenuTriggerFor]="profile"
          >
            <officer-avatar [role]="u().role" />
          </button>
        </mat-toolbar>
        <mat-menu #notifications
          ><div class="menu">
            <alert-list [compact]="true" />
            <div
              style="border-top:1px solid var(--line);margin-top:8px;padding-top:8px;text-align:center"
            >
              <a routerLink="/alerts">{{ 'Open Alerts Center ↗' | tr }}</a>
            </div>
          </div></mat-menu
        >
        <mat-menu #profile
          ><div class="menu stack">
            <div class="row">
              <officer-avatar [role]="u().role" />
              <strong>{{ u().name }} · {{ u().rank | tr }}</strong>
            </div>
            <small
              >{{ u().unit | tr }} · {{ scope() | tr }}<br />{{ u().clearanceLevel | tr }} ·
              {{ u().pisNumber }}</small
            >
            @if (s.can('post')) {
              <label
                >{{ 'District filter' | tr
                }}<select
                  [value]="s.filter()"
                  (click)="$event.stopPropagation()"
                  (change)="change($event)"
                >
                  <option value="">{{ 'Whole posting' | tr }}</option>
                  @for (d of districts(); track d) {
                    <option [value]="d">{{ d | tr }}</option>
                  }
                </select></label
              >
            }
            <button (click)="s.logout()"><i ico="log-out"></i>{{ 'Log out' | tr }}</button>
          </div></mat-menu
        >
        <div class="banner mono">{{ cfg.banner | tr }}</div>
        <main><router-outlet (activate)="top()" /></main> </mat-sidenav-content
    ></mat-sidenav-container>
  }`,
  styles: `
    mat-sidenav-container {
      height: 100dvh;
      background: var(--app);
      color: var(--ink);
    }
    mat-sidenav {
      width: 232px;
      border-radius: 0;
      background: linear-gradient(165deg, #0c274b, #081b36 60%, #071730);
      color: #edf6ff;
      border: none;
    }
    .nav {
      display: flex;
      flex-direction: column;
      min-height: 100%;
      padding: 24px 14px 16px;
    }
    .brand {
      font-size: 23px;
      line-height: 1.35;
      letter-spacing: -0.025em;
      padding: 0 10px 20px;
      border-bottom: 1px solid #ffffff20;
      margin-bottom: 4px;
    }
    .nav small {
      font-size: 10px;
      color: #8ca7c9;
      font-weight: 650;
      letter-spacing: 1.65px;
      margin: 20px 14px 12px;
    }
    .nav a {
      display: flex;
      gap: 13px;
      color: #dbeafe;
      padding: 12px 14px;
      align-items: center;
      font-size: 14px;
      font-weight: 500;
      border-radius: 8px;
      margin-bottom: 4px;
      text-decoration: none;
    }
    .nav a:hover {
      background: #143057;
    }
    .nav .current {
      background: linear-gradient(105deg, #1665ee, #1655c9);
      box-shadow:
        inset 3px 0 #69d7ff,
        0 3px 10px #0002;
      color: white;
    }
    .nav a span {
      margin-left: auto;
      background: #ffffff25;
      padding: 0 7px;
      border-radius: 6px;
    }
    .posting {
      --portrait-ring: #ffffff35;
      --portrait-size: 34px;
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: auto;
      border-top: 1px solid #ffffff24;
      padding: 18px 4px 0;
      font-size: 12px;
      color: #acc1dd;
    }
    .posting strong {
      color: white;
      font-weight: 600;
      font-size: 14px;
    }
    .posting .mono {
      margin: 4px 0;
    }
    mat-toolbar {
      background: var(--surface);
      color: var(--ink);
      padding: 0 24px;
      gap: 14px;
      height: 66px;
      border-bottom: 1px solid var(--line);
    }
    h3 {
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .avatar {
      --portrait-size: 35px;
      --portrait-ring: var(--line);
      padding: 0;
      min-height: 0;
      border: 0;
    }
    .avatar:hover {
      --portrait-ring: var(--blue);
    }
    .menu {
      padding: 12px 18px;
      min-width: 240px;
      max-height: 70vh;
    }
    .quick {
      font-weight: 500;
      color: var(--muted);
      background: var(--app);
      min-height: 34px;
      padding: 5px 10px;
    }
    kbd {
      font: 11px var(--app-font);
      padding: 2px 5px;
      border: 1px solid var(--line);
      border-radius: 5px;
      background: var(--surface);
      margin-left: 15px;
    }
    .nav a {
      transition:
        color 0.2s,
        background 0.2s,
        transform 0.2s;
    }
    .nav a:hover {
      transform: translateX(3px);
    }
    @media (max-width: 1220px) {
      .quick span,
      .quick kbd {
        display: none;
      }
      .quick {
        border: none;
        background: transparent;
        padding: 6px;
      }
    }
    @media (max-width: 1060px) {
      mat-toolbar {
        gap: 6px;
      }
    }
    .bell {
      position: relative;
    }
    .bell b {
      position: absolute;
      top: -1px;
      right: -3px;
      font-size: 10px;
      background: #cd2940;
      color: white;
      padding: 2px 5px;
      border-radius: 12px;
    }
    main {
      padding: 22px 26px 48px;
      max-width: 1700px;
      margin: auto;
    }
    .banner {
      text-wrap: balance;
      font-size: 10px;
      text-align: center;
      color: var(--muted);
      letter-spacing: 0.65px;
      padding: 6px 8px 0;
    }
    @media (max-width: 900px) {
      mat-toolbar h3.grow {
        font: 600 15px var(--app-font);
      }
      mat-toolbar {
        gap: 5px;
        padding: 0 12px;
        height: 57px;
      }
      main {
        padding: 14px 12px 32px;
      }
      .banner {
        font-size: 8px;
      }
    }
  `,
})
export class Shell {
  s = inject(Store);
  cfg = APP_CONSTANTS;
  u = this.s.user;
  language = inject(Language);
  router = inject(Router);
  dialogs = inject(MatDialog);
  mobile = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 980px)')
      .pipe(map((r) => r.matches)),
    { initialValue: innerWidth <= 980 },
  );
  url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  links = computed(() => nav.filter((i) => this.s.can(i[0])));
  page = computed(() => nav.find((i) => this.url().startsWith('/' + i[0]))?.[1]);
  districts = computed(() => [...new Set(this.s.base().map((c) => c.homeJurisdiction.district))]);
  scope = computed(() => {
    const j = this.u().jurisdiction;
    return (
      this.s.filter() ||
      {
        National: 'All India',
        District: j.district,
        Circle: j.subDivision,
        Station: j.policeStationCode,
        Zone: j.zone,
        State: j.state,
        Cell: j.state,
      }[j.scopeLevel]
    );
  });
  private tick = toSignal(timer(0, 1000), { initialValue: 0 });
  clock = computed(() => {
    this.tick();
    return new Date().toLocaleString(this.language.locale(), {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    });
  });
  top() {
    document.querySelector('mat-sidenav-content')?.scrollTo({ top: 0 });
  }
  async search() {
    if (this.dialogs.openDialogs.length || !this.s.valid()) return;
    const { Search } = await import('./shared/search');
    // The session can expire or another dialog can open while the search module loads.
    if (this.dialogs.openDialogs.length || !this.s.valid()) return;
    this.dialogs.open(Search, {
      data: this.links(),
      width: '590px',
      maxWidth: '94vw',
      autoFocus: 'input',
      ariaLabel: this.language.text('Search workspace'),
    });
  }
  hotkey(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!e.repeat) this.search();
    }
  }
  change(e: Event) {
    this.s.filter.set((e.target as HTMLSelectElement).value);
    this.router.navigateByUrl('/dashboard');
  }
  ngOnDestroy() {
    this.dialogs.closeAll();
  }
}
