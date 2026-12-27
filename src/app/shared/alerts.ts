import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { Icon, TimeAgo } from './ui';
@Component({
  selector: 'alert-list',
  imports: [Icon, TimeAgo, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div class="between">
      <h3>Live alerts · {{ s.unread().length }}</h3>
      <button class="link" (click)="s.read()">Mark all read</button>
    </div>
    <div class="feed">
      @for (a of s.alerts(); track a.id) {
        <div class="item" [style.opacity]="a.read ? 0.7 : 1">
          <div class="between">
            <a [routerLink]="['/criminals', a.subjectId]" (click)="s.read(a.id)">{{
              a.subjectAlias
            }}</a
            ><small>{{ a.timestamp | ago }}</small>
          </div>
          <div class="between">
            <span [class]="a.severity">{{ a.message }}</span>
            <div class="actions">
              <a
                class="icon"
                routerLink="/map"
                [queryParams]="{ targetIds: a.subjectId }"
                title="Show on map"
                ><i ico="map"></i
              ></a>
              @if (!a.read) {
                <button class="icon" title="Mark read" (click)="s.read(a.id)">
                  <i ico="check"></i>
                </button>
              }
              @if (a.dispatchedToPcr) {
                <small>Dispatched</small>
              } @else if (s.can('sight')) {
                <button class="icon" title="Simulate PCR dispatch" (click)="s.read(a.id, true)">
                  <i ico="siren"></i>
                </button>
              }
            </div>
          </div>
        </div>
      } @empty {
        <p class="empty">No alerts for this posting</p>
      }
    </div>`,
  styles:
    '.feed{max-height:335px;overflow:auto;font-size:12px}.item{padding:9px 0}.icon{width:26px;height:27px}',
})
export class Alerts {
  s = inject(Store);
}
