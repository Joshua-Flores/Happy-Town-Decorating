import { CONFIG } from '../config';
import type { City, Solid } from '../data/types';
import { CAR } from '../models/city';

type Spot = [number, number];
export type CarKind = 'taxi' | 'carRed' | 'carBlue' | 'carMint' | 'carWhite';
const KINDS: CarKind[] = ['taxi', 'carBlue', 'taxi', 'carRed', 'taxi', 'carWhite', 'taxi', 'carMint', 'taxi', 'carBlue'];
const STEP = 0.5, AXLE = CAR.long * 0.31;
const away = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** A way that cars go, as spots half a meter apart. `stops` are where they wait for a crossing, and the crossing itself. */
interface Route { at: Spot[]; corner: boolean[]; long: number; stops: { line: number; until: number; area: City['crossings'][number] }[] }

function routeOf({ through }: City['routes'][number], crossings: City['crossings']): Route {
  const { turn, line } = CONFIG.city.traffic, at: Spot[] = [], corner: boolean[] = [];
  const add = (p: Spot, bend: boolean) => { at.push(p); corner.push(bend); };
  // Straight on, and around each corner in a quarter of a circle.
  through.slice(1).forEach((b, i) => {
    const a = through[i], next = through[i + 2], l = away(a, b), d: Spot = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], from = i ? turn : 0, to = next ? l - turn : l;
    for (let s = from; s < to; s += STEP) add([a[0] + d[0] * s, a[1] + d[1] * s], false);
    if (!next) return;
    const m = away(b, next), e: Spot = [(next[0] - b[0]) / m, (next[1] - b[1]) / m], n = Math.round((turn * Math.PI) / 2 / STEP);
    for (let k = 0; k < n; k++) { const q = (k / n) * (Math.PI / 2), s = turn * (1 - Math.sin(q)), f = turn * (1 - Math.cos(q)); add([b[0] - d[0] * s + e[0] * f, b[1] - d[1] * s + e[1] * f], true); }
  });
  const stops = crossings.flatMap((area) => {
    const on = at.map(([x, z]) => x > area.x[0] && x < area.x[1] && z > area.z[0] && z < area.z[1]), first = on.indexOf(true), last = on.lastIndexOf(true);
    return first < 0 ? [] : [{ line: first * STEP - line, until: last * STEP, area }];
  });
  return { at, corner, long: at.length * STEP, stops };
}

export class Car {
  speed = 0;
  /** `s` is how far along its way the middle of it is, in meters. */
  constructor(readonly kind: CarKind, readonly route: Route, public s: number) {}
  private spot(s: number): Spot { const { at } = this.route, i = Math.max(0, Math.min(at.length - 1.001, s / STEP)), k = Math.floor(i), t = i - k; return [at[k][0] + (at[k + 1][0] - at[k][0]) * t, at[k][1] + (at[k + 1][1] - at[k][1]) * t]; }
  /** Its middle and the way it faces, from where its front and back wheels are. */
  get place(): { at: Spot; facing: number } { const a = this.spot(this.s + AXLE), b = this.spot(this.s - AXLE); return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], facing: Math.atan2(a[0] - b[0], a[1] - b[1]) }; }
  get nose(): number { return this.s + CAR.long / 2; }
}

/** The cars. They drive around on their own, wait when somebody crosses the street, and stop for anybody in front of them. */
export class Traffic {
  readonly cars: Car[] = [];
  private readonly routes: Route[];

  constructor({ routes, crossings }: Pick<City, 'routes' | 'crossings'>) {
    this.routes = routes.map((r) => routeOf(r, crossings));
    this.routes.forEach((r, i) => { const n = routes[i].cars; for (let k = 0; k < n; k++) this.cars.push(new Car(KINDS[this.cars.length % KINDS.length], r, ((k + 0.25 + i * 0.17) / n) * r.long)); });
  }

  /** `people` is everybody on foot, with paws or feet. */
  step(dt: number, people: readonly Spot[]): void {
    if (!dt) return;
    const { speed, corner, speedUp, brake, gap, nearCrossing, person, side, look } = CONFIG.city.traffic;
    for (const car of this.cars) {
      const { route, nose } = car, { at } = car.place;
      let room = Infinity; // how far it can go before it has to stand still
      for (const other of this.cars) if (other !== car && other.route === route) { const ahead = (other.s - car.s + route.long) % route.long; room = Math.min(room, ahead - CAR.long - gap); }
      for (const { line, until, area: { x, z } } of route.stops) if (line - nose > -0.4 && line - nose < look && nose < until && people.some(([a, b]) => a > x[0] - nearCrossing && a < x[1] + nearCrossing && b > z[0] - nearCrossing && b < z[1] + nearCrossing)) room = Math.min(room, Math.max(0, line - nose));
      for (const p of people) {
        if (away(p, at) > look + CAR.long) continue;
        for (let k = Math.floor((car.s + CAR.long * 0.25) / STEP); k * STEP < nose + look && k < route.at.length; k++) if (away(route.at[k], p) < CAR.wide / 2 + side) { room = Math.min(room, Math.max(0, k * STEP - nose - person + CAR.wide / 2)); break; }
      }
      const bend = [0, 1.5, 3, 4.5].some((d) => route.corner[Math.floor((nose + d) / STEP)]) || route.corner[Math.floor((car.s - AXLE) / STEP)], want = Math.min(bend ? corner : speed, Math.sqrt(2 * brake * 0.7 * Math.max(0, room)));
      car.speed = want < car.speed ? Math.max(want, car.speed - brake * dt) : Math.min(want, car.speed + speedUp * dt);
      if (room <= 0.02) car.speed = 0;
      car.s = (car.s + Math.min(car.speed * dt, Math.max(0, room))) % route.long;
    }
  }

  /** Whether there is a car at a spot, or right next to it. */
  at([x, z]: Spot): boolean {
    const { room } = CONFIG.city.traffic.wait;
    return this.cars.some((c) => { const { at, facing } = c.place, dx = x - at[0], dz = z - at[1], cos = Math.cos(facing), sin = Math.sin(facing); return Math.abs(cos * dx - sin * dz) < CAR.wide / 2 + room && Math.abs(sin * dx + cos * dz) < CAR.long / 2 + room; });
  }

  /** Nobody can walk through a car. */
  get solids(): Solid[] { return this.cars.map((c) => { const { at, facing } = c.place; return { at, turn: facing, half: [CAR.wide / 2, CAR.long / 2], high: 0 }; }); }
}
