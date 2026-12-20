// The bounce, treated as a rigid sphere meeting the ground: normal impulse from restitution,
// Coulomb friction with rotation, a tilted surface where the ball digs in, and a seam term.
// The same axes as the flight model: x down the pitch, y towards off, z up.
import { Ball, DEG } from './constants';
import type { Vec3 } from './trajectory';

export interface Pitch {
  moisture: number; // soil water content by mass, 0.08 .. 0.22
  grass: number; // 0 bare .. 1 lush
  roughness: number; // 0 rolled .. 1 broken up
  hardness: number; // 0 soft .. 1 very hard
  grassGrip: number; // HYPOTHESIS: does grass help the seam bite? -1 .. 1
}

export const DEFAULT_PITCH: Pitch = { moisture: 0.13, grass: 0.3, roughness: 0.1, hardness: 0.7, grassGrip: 0.5 };

const INERTIA = 0.4; // I = k m R^2, taken as a uniform solid sphere
const SEAM_KAPPA = 0.22; // sideways impulse per unit normal impulse at full bite
const SEAM_WINDOW = 12; // degrees of tilt over which the ball still lands on the seam

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export interface Surface {
  restitution: number;
  friction: number;
  rampDeg: number; // effective backward tilt of the deformed surface
  seamBite: number;
}

export function pitchSurface(p: Pitch): Surface {
  // Howard: restitution rises as the pitch dries, to about 0.4 at 0.12, then drops as it cracks.
  const restitution =
    p.moisture >= 0.12
      ? 0.4 - 1.8 * (p.moisture - 0.12)
      : 0.3 + 0.1 * clamp((p.moisture - 0.1) / 0.02, 0, 1);
  // Friction rises with water and with a broken surface (Howard); grass lubricates (McAuliffe & Gibbs).
  const friction =
    (0.6 + (2.6 - 1.6 * p.hardness) * (p.moisture - 0.12) + 0.2 * p.roughness - 0.1 * (p.hardness - 0.5)) *
    (1 - 0.25 * p.grass);
  const rampDeg = 2 + 6 * (1 - p.hardness) + 8 * Math.max(0, p.moisture - 0.12);
  const seamBite = Math.max(
    0,
    (1.2 - 0.7 * p.hardness) * (1 + 4 * (p.moisture - 0.12)) * (1 + p.grassGrip * p.grass),
  );
  return { restitution, friction: Math.max(0.15, friction), rampDeg, seamBite };
}

export interface ImpactInput {
  v: Vec3; // velocity just before the bounce
  omega: Vec3; // rad/s
  seamDeg: number; // seam angle to the direction of travel
  tiltDeg: number; // how far the seam leans from vertical
}

export interface ImpactResult {
  v: Vec3;
  omega: Vec3;
  surface: Surface;
  normalImpulse: number; // N s
  frictionImpulse: Vec3;
  seamImpulse: number; // N s, + towards off
  gripped: boolean; // true if sliding stopped before the ball left the ground
  seamEngagement: number; // 0..1
  deviationDeg: number; // change of horizontal direction, + towards off
  speedKept: number;
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: Vec3) => Math.hypot(...a);
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function impact(ball: Ball, pitch: Pitch, input: ImpactInput): ImpactResult {
  const surface = pitchSurface(pitch);
  const { v, omega } = input;
  const R = ball.diameter / 2;
  const ramp = surface.rampDeg * DEG;
  const n: Vec3 = [-Math.sin(ramp), 0, Math.cos(ramp)];
  const vn = dot(v, n);
  const vt = add(v, mul(n, -vn));
  const r = mul(n, -R);
  const slip = add(vt, cross(omega, r));
  const slipSpeed = len(slip);

  const Jn = -(1 + surface.restitution) * ball.mass * vn;
  const toStick = (ball.mass * slipSpeed * INERTIA) / (1 + INERTIA);
  const gripped = toStick <= surface.friction * Jn;
  const Jf = slipSpeed > 0 ? mul(slip, -Math.min(toStick, surface.friction * Jn) / slipSpeed) : ([0, 0, 0] as Vec3);

  // The raised seam resists motion across itself, turning the ball towards where it points.
  const heading = Math.atan2(v[1], v[0]);
  const relative = input.seamDeg * DEG - heading;
  const engagement = Math.exp(-((input.tiltDeg / SEAM_WINDOW) ** 2));
  const seamImpulse = SEAM_KAPPA * surface.seamBite * engagement * Math.sin(relative) * Jn;
  const side: Vec3 = [-Math.sin(heading), Math.cos(heading), 0];

  const out = add(v, mul(add(add(mul(n, Jn), Jf), mul(side, seamImpulse)), 1 / ball.mass));
  const spun = add(omega, mul(cross(r, Jf), 1 / (INERTIA * ball.mass * R * R)));
  return {
    v: out,
    omega: spun,
    surface,
    normalImpulse: Jn,
    frictionImpulse: Jf,
    seamImpulse,
    gripped,
    seamEngagement: engagement,
    deviationDeg: (Math.atan2(out[1], out[0]) - heading) / DEG,
    speedKept: len(out) / len(v),
  };
}
