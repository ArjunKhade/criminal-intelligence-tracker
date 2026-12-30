import { TranslatePipe } from '../core/language';
import { Component, ChangeDetectionStrategy, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { Icon, TimeAgo } from './ui';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
@Component({
  selector: 'alert-list',
  imports: [TranslatePipe, Icon, TimeAgo, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <header class="between">
      <h3 class="row">
        <span class="beacon" [class.off]="s.feedPaused()"></span
        >{{ (s.feedPaused() ? 'Demo feed paused' : 'Live alerts') | tr }}
        <span class="pill">{{ s.unread().length }}</span>
      </h3>
      <div class="actions">
        <button class="link" [disabled]="!unread().length" (click)="mark()">
          {{
            (filter() === 'All' || filter() === 'Unread' ? 'Mark all read' : 'Mark shown read') | tr
          }}
        </button>
        <button
          class="icon"
          [title]="(s.feedPaused() ? 'Resume simulated alerts' : 'Pause simulated alerts') | tr"
          (click)="s.feedPaused.set(!s.feedPaused()); $event.stopPropagation()"
        >
          <i [ico]="s.feedPaused() ? 'play' : 'pause'"></i>
        </button>
      </div>
    </header>
    @if (!compact()) {
      <nav class="segment" [attr.aria-label]="'Alert filter' | tr">
        @for (tab of tabs; track tab) {
          <button [attr.aria-pressed]="filter() === tab" (click)="filter.set(tab)">
            {{ tab | tr }}
          </button>
        }
      </nav>
    }
    <div class="feed" [class.compact]="compact()">
      @for (a of rows(); track a.id) {
        <article class="item" [class.read]="a.read">
          <i
            [class]="'badge ' + a.severity.toLowerCase()"
            [ico]="
              a.severity === 'CRITICAL'
                ? 'siren'
                : a.severity === 'WARNING'
                  ? 'triangle-alert'
                  : 'map-pin'
            "
          ></i>
          <div class="grow">
            <div class="between">
              <a [routerLink]="['/criminals', a.subjectId]" (click)="s.read(a.id)">{{
                a.subjectAlias
              }}</a><small>{{ a.timestamp | ago: minute() }}</small>
            </div>
            <div class="between">
              <span class="message grow">{{ a.message | tr }}</span>
              <div class="actions">
                @if (s.find(a.subjectId)) {
                  <a
                    class="icon"
                    routerLink="/map"
                    [queryParams]="{ targetIds: a.subjectId }"
                    [title]="'Show on map' | tr"
                    ><i ico="map"></i
                  ></a>
                }
                @if (!a.read) {
                  <button class="icon" [title]="'Mark read' | tr" (click)="s.read(a.id)">
                    <i ico="check"></i>
                  </button>
                }
                @if (a.dispatchedToPcr) {
                  <small>{{ 'Dispatched' | tr }}</small>
                } @else if (s.can('sight') && s.find(a.subjectId)) {
                  <button
                    class="icon"
                    [title]="'Simulate PCR dispatch' | tr"
                    (click)="s.read(a.id, true)"
                  >
                    <i ico="siren"></i>
                  </button>
                }
              </div>
            </div>
          </div>
        </article>
      } @empty {
        <p class="empty">
          {{ (filter() === 'Unread' ? 'All alerts read' : 'No matching alerts') | tr }}
        </p>
      }
    </div>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    header {
      gap: 2px;
    }
    .link {
      font-size: 12px;
      padding-inline: 4px;
    }
    .segment {
      margin: 9px 0;
      border: 0;
    }
    .segment button {
      flex: 1;
      padding: 6px;
    }
    .beacon {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #08b989;
      animation: blink 2s ease-out infinite;
    }
    .beacon.off {
      background: var(--muted);
      animation: none;
    }
    @keyframes blink {
      0% {
        box-shadow: 0 0 0 0 #08b98966;
      }
      90%,
      100% {
        box-shadow: 0 0 0 6px transparent;
      }
    }
    .feed {
      height: 276px;
      overflow: auto;
      scrollbar-width: thin;
      font-size: 12px;
    }
    .compact {
      height: auto;
      max-height: 360px;
    }
    article {
      display: flex;
      align-items: flex-start;
      gap: 11px;
      padding: 12px 2px;
      animation: incoming 0.35s both;
    }
    article:first-child {
      border-top: none;
    }
    @keyframes incoming {
      from {
        transform: translateY(-7px);
        opacity: 0;
      }
    }
    .badge {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      font-size: 16px;
      background: color-mix(in srgb, currentColor 10%, transparent);
    }
    .info {
      color: var(--blue);
    }
    .critical {
      color: var(--red);
    }
    .warning {
      color: var(--amber);
    }
    .message {
      line-height: 1.4;
      color: var(--muted);
    }
    article a {
      color: var(--ink);
      font-weight: 680;
    }
    .read a,
    .read i {
      color: var(--muted);
      font-weight: 500;
    }
    .read .badge {
      background: var(--app);
    }
    .actions {
      gap: 1px;
    }
    .actions .icon {
      width: 26px;
      height: 28px;
      color: var(--muted);
    }
    .icon i {
      font-size: 15px;
    }
    @media (max-width: 500px) {
      .badge {
        width: 26px;
        height: 26px;
      }
      article {
        gap: 7px;
      }
      .segment button {
        font-size: 11px;
      }
    }
  `,
})
export class Alerts {
  s = inject(Store);
  compact = input(false);
  minute = toSignal(interval(60000), { initialValue: 0 });
  tabs = ['All', 'Unread', 'Critical', 'Dispatched'];
  filter = signal('All');
  rows = computed(() =>
    this.s.alerts().filter((a) => {
      switch (this.filter()) {
        case 'Unread':
          return !a.read;
        case 'Critical':
          return a.severity === 'CRITICAL';
        case 'Dispatched':
          return a.dispatchedToPcr;
        default:
          return true;
      }
    }),
  );
  unread = computed(() => this.rows().filter((a) => !a.read));
  mark() {
    this.s.read(
      undefined,
      false,
      this.unread().map((a) => a.id),
    );
  }
}
