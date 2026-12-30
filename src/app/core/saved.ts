import { computed, inject, Injectable, signal } from '@angular/core';
import { Store } from './store';

@Injectable({ providedIn: 'root' })
export class Saved {
  private store = inject(Store);
  private key = 'netra.saved.v1';
  private records = signal<Record<string, string[]>>(
    JSON.parse(localStorage.getItem(this.key) ?? '{}'),
  );
  private owner = computed(() => this.store.user()?.id ?? '');
  private ids = computed(() => this.records()[this.owner()] ?? []);
  // Bookmarks can outlive a posting or a temporary grant. Resolve IDs against current access.
  list = computed(() => this.store.subjects().filter((c) => this.ids().includes(c.id)));
  has(id: string) {
    return this.list().some((c) => c.id === id);
  }
  toggle(id: string) {
    if (!this.store.find(id)) return;
    const ids = this.ids();
    this.records.set({
      ...this.records(),
      [this.owner()]: ids.includes(id) ? ids.filter((v) => v !== id) : [id, ...ids],
    });
    localStorage.setItem(this.key, JSON.stringify(this.records()));
  }
}
