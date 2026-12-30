// Nan's loyalty card: what is kept between trips, and what each stamp opens.
import { ITEMS, FIRST, CARTS, MEETS } from './goods.js';

/** say: the thing to try. did: is it done, from the end of a trip and all that is kept. gives: an item, a trolley, a scarf or the rush hour. */
export const STAMPS = [
  { id: 'roll', say: '20 things in one roll', did: (r) => r.best >= 20, item: 'board' },
  { id: 'third', say: 'Get to department 3', did: (r) => r.room >= 3, cart: 'other' },
  { id: 'react', say: 'Put two things in the trolley that react', did: (r, p) => Object.keys(p.met).length >= 1, item: 'honey' },
  { id: 'first', say: 'Get what\'s on the list with your first push', did: (r) => r.first >= 1, item: 'voucher' },
  { id: 'domino', say: '14 cereal boxes in one roll', did: (r) => r.bestDom >= 14, item: 'dryer' },
  { id: 'people', say: 'Bump into 6 people in one trip', did: (r) => (r.tally.shopper ?? 0) >= 6, item: 'batteries' },
  { id: 'fifth', say: 'Get to department 5', did: (r) => r.room >= 5, cart: 'small' },
  { id: 'big', say: '50 things in one roll', did: (r) => r.best >= 50, item: 'fireworks' },
  { id: 'points', say: '10 000 points in one trip', did: (r) => r.score >= 10000, cart: 'big' },
  { id: 'tills', say: 'Get to the express till', did: (r) => r.won, rush: true },
  { id: 'six', say: 'Find 6 things that react', did: (r, p) => Object.keys(p.met).length >= 6, scarf: 'gold' },
  { id: 'rush', say: 'Get through the rush hour', did: (r) => r.won && r.rush, scarf: 'rainbow' },
];
export const blankCard = () => ({ stamps: {}, points: 0, trips: 0, best: 0, met: {}, keep: null, cart: 'wonky', rush: false, know: {}, day: null });
export class Card {
  constructor(app) { this.app = app; this.p = { ...blankCard(), ...(app.store.load('card', 1) ?? {}) }; }
  save() { this.app.store.save('card', 1, this.p); }
  has(what, name) { return STAMPS.some((s) => this.p.stamps[s.id] && s[what] === name); }
  get pool() { return [...FIRST, ...Object.keys(ITEMS).filter((i) => this.has('item', i))]; }
  get carts() { return Object.keys(CARTS).filter((c) => c === 'wonky' || this.has('cart', c)); }
  get scarf() { return this.has('scarf', 'rainbow') ? 'rainbow' : this.has('scarf', 'gold') ? 'gold' : null; }
  get options() { return { pool: this.pool, cart: this.carts.includes(this.p.cart) ? this.p.cart : 'wonky', keep: this.p.keep, rush: this.p.rush && this.has('rush', true), ...(this.p.stamps.tills ? { rooms: this.p.stamps.rush ? 7 : 6 } : {}) }; }
  met(id) { if (!this.p.met[id]) { this.p.met[id] = 1; this.save(); return true; } return false; }
  knows(id) { return !!this.p.know[id]; }
  learnt(id) { if (!this.p.know[id]) { this.p.know[id] = 1; this.save(); } }
  /** A trip is over. Answers what is new because of it. */
  trip(r) {
    const p = this.p, fresh = [];
    p.trips++; p.points += r.score; const record = r.score > p.best; if (record) p.best = r.score;
    if (r.items.length) p.keep = r.items[r.items.length - 1];
    if (r.daily) p.day = { day: r.day, best: Math.max(p.day?.day === r.day ? p.day.best : 0, r.score) };
    for (const s of STAMPS) if (!p.stamps[s.id] && s.did(r, p)) { p.stamps[s.id] = 1; fresh.push(s); }
    this.save();
    return { fresh, record };
  }
}
export const reacts = Object.keys(MEETS).length;
export const givesWhat = (s) => (s.item ? ITEMS[s.item].name : s.cart ? CARTS[s.cart].name : s.rush ? 'Rush hour' : s.scarf === 'gold' ? 'A gold scarf' : 'A rainbow scarf');
