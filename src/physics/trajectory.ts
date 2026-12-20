// Coordinates (right handed): x down the pitch towards the batter,
// y to the bowler's left (the off side of a right-hander), z up.

import { Ball, DEG, G, MPH } from './constants';
import { forceScale, liftCoefficient, radius, reynolds, rpmToRad, spinParameter } from './aero';
import { rk4Step } from './integrator';
import { Surface, SwingState, swingState } from './swing';
import { seamAt } from './wobble';

export interface Delivery extends Surface {
  speedMph: number;
  spinRpm: number; // backspin about the seam's normal
  lineDeg: number; // initial horizontal direction, + towards off
  elevationDeg: number; // initial vertical direction, + upwards
  releaseHeight: number; // m
  crosswind?: number; // m/s, + blowing towards off
  tailwind?: number; // m/s, + blowing from the bowler towards the batter
  wobbleDeg?: number; // how far the seam rocks each side of its average
  wobblePhaseDeg?: number; // where in its rock the ball is at release
  omega?: Vec3; // rad/s; overrides spinRpm and the seam axis (used after the bounce)
}

export const DEFAULT_DELIVERY: Delivery = {
  speedMph: 75,
  seamDeg: 20,
  tiltDeg: 0,
  wear: 0.1,
  shine: 0,
  spinRpm: 700,
  lineDeg: 0,
  elevationDeg: -3.5,
  releaseHeight: 2.1,
};

export type Vec3 = [number, number, number];

export interface Forces {
  drag: Vec3;
  magnus: Vec3;
  swing: Vec3;
  gravity: Vec3;
}

export interface Sample {
  t: number;
  p: Vec3;
  v: Vec3;
  speed: number;
  re: number;
  aero: SwingState;
  cl: number;
  spinParameter: number;
  forces: Forces;
}

const norm = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Unit spin axis: minus the seam-plane normal, rolled about x by the tilt. */
export function spinAxis(seamDeg: number, tiltDeg: number): Vec3 {
  const s = Math.sin(seamDeg * DEG);
  const c = Math.cos(seamDeg * DEG);
  const tilt = tiltDeg * DEG;
  return [s, -c * Math.cos(tilt), -c * Math.sin(tilt)];
}

export function evaluate(ball: Ball, d: Delivery, p: Vec3, v: Vec3, t: number): Sample {
  const speed = norm(v);
  // Aerodynamic forces depend on velocity relative to the air.
  const air: Vec3 = [v[0] - (d.tailwind ?? 0), v[1] - (d.crosswind ?? 0), v[2]];
  const airspeed = norm(air);
  const vhat = scale(air, 1 / airspeed);
  const re = reynolds(ball, airspeed);
  // The seam holds its orientation in space, so its angle is measured against the current heading.
  const heading = Math.atan2(air[1], air[0]) / DEG;
  const seam = seamAt(d, t);
  const aero = swingState(ball, re, { ...d, tiltDeg: seam.tiltDeg, seamDeg: seam.seamDeg - heading });
  const qa = forceScale(ball, airspeed);

  const omega = d.omega ?? (spinAxis(d.seamDeg, d.tiltDeg).map((c) => c * rpmToRad(d.spinRpm)) as Vec3);
  const spin = norm(omega);
  const S = spinParameter(ball, spin, airspeed);
  const cl = liftCoefficient(ball, S);
  const sideways = cross([0, 0, 1], vhat);
  const sideLen = norm(sideways) || 1;

  const forces: Forces = {
    drag: scale(vhat, -qa * aero.cd),
    magnus: spin > 0 ? scale(cross(scale(omega, 1 / spin), vhat), qa * cl) : [0, 0, 0],
    swing: scale(sideways, (qa * aero.cs) / sideLen),
    gravity: [0, 0, -ball.mass * G],
  };
  return { t, p, v, speed, re, aero, cl, spinParameter: S, forces };
}

export interface Flight {
  samples: Sample[];
  pitched: boolean; // reached the ground before the far plane
  end: Sample;
  lateral: number; // y at the end
  swingDeviation: number; // lateral difference caused by the side force alone
  magnusDeviation: number; // lateral difference caused by Magnus alone
}

export interface SimOptions {
  distance?: number; // m, release to the batter
  dt?: number;
  start?: { p: Vec3; v: Vec3; t: number }; // continue a flight from this state
  swing?: boolean;
  magnus?: boolean;
}

export const FLIGHT_DISTANCE = 17.7;

type Options = Required<Omit<SimOptions, 'start'>> & Pick<SimOptions, 'start'>;

function integrate(ball: Ball, d: Delivery, o: Options) {
  const v0 = d.speedMph * MPH;
  const el = d.elevationDeg * DEG;
  const line = d.lineDeg * DEG;
  let y = o.start
    ? [...o.start.p, ...o.start.v]
    : [
        0, 0, d.releaseHeight,
        v0 * Math.cos(el) * Math.cos(line), v0 * Math.cos(el) * Math.sin(line), v0 * Math.sin(el),
      ];
  const sampleOf = (s: number[], t: number) => evaluate(ball, d, [s[0], s[1], s[2]], [s[3], s[4], s[5]], t);
  const f = (s: number[], t: number) => {
    const { forces } = sampleOf(s, t);
    const sum = (i: number) =>
      (forces.drag[i] + forces.gravity[i] + (o.magnus ? forces.magnus[i] : 0) + (o.swing ? forces.swing[i] : 0)) /
      ball.mass;
    return [s[3], s[4], s[5], sum(0), sum(1), sum(2)];
  };

  const t0 = o.start?.t ?? 0;
  const samples: Sample[] = [sampleOf(y, t0)];
  const floor = radius(ball);
  let t = t0;
  let pitched = false;
  while (t < t0 + 4) {
    const next = rk4Step(f, y, t, o.dt);
    const xFrac = next[0] >= o.distance ? (o.distance - y[0]) / (next[0] - y[0]) : Infinity;
    const zFrac = next[2] <= floor && next[5] < 0 ? (y[2] - floor) / (y[2] - next[2]) : Infinity;
    const frac = Math.min(xFrac, zFrac);
    if (frac <= 1) {
      const end = y.map((val, i) => val + frac * (next[i] - val));
      pitched = zFrac < xFrac;
      samples.push(sampleOf(end, t + frac * o.dt));
      break;
    }
    y = next;
    t += o.dt;
    samples.push(sampleOf(y, t));
  }
  return { samples, pitched, end: samples[samples.length - 1] };
}

// Animated pages ask for the same flights on every frame, so keep the recent ones.
const cache = new Map<string, Flight>();
const CACHE_SIZE = 600;

/** Deterministic: the same ball and delivery always give the same flight. */
export function simulate(ball: Ball, d: Delivery, options: SimOptions = {}): Flight {
  const key = JSON.stringify([ball, d, options]);
  const seen = cache.get(key);
  if (seen) return seen;
  const flight = compute(ball, d, options);
  if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value as string);
  cache.set(key, flight);
  return flight;
}

function compute(ball: Ball, d: Delivery, options: SimOptions = {}): Flight {
  const o: Options = { distance: FLIGHT_DISTANCE, dt: 0.002, swing: true, magnus: true, ...options };
  const main = integrate(ball, d, o);
  const noSwing = integrate(ball, d, { ...o, swing: false });
  const noMagnus = integrate(ball, d, { ...o, magnus: false });
  return {
    ...main,
    lateral: main.end.p[1],
    swingDeviation: main.end.p[1] - noSwing.end.p[1],
    magnusDeviation: main.end.p[1] - noMagnus.end.p[1],
  };
}

/** The flight up to the ground or the batter, without the extra runs that split the movement into its causes. */
export const firstLeg = (ball: Ball, d: Delivery) => integrate(ball, d, { distance: FLIGHT_DISTANCE, dt: 0.002, swing: true, magnus: true });

/** Linear interpolation of position at time t. */
export function positionAt(flight: Flight, t: number): Sample {
  const s = flight.samples;
  let i = 0;
  while (i < s.length - 1 && s[i + 1].t <= t) i++;
  const a = s[i];
  const b = s[Math.min(i + 1, s.length - 1)];
  const k = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
  return { ...a, p: [0, 1, 2].map((j) => a.p[j] + k * (b.p[j] - a.p[j])) as Vec3 };
}
