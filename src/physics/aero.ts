import { Ball } from './constants';

export const radius = (b: Ball) => b.diameter / 2;
export const area = (b: Ball) => Math.PI * radius(b) ** 2;

/** Re = rho v D / mu */
export const reynolds = (b: Ball, v: number) => (b.airDensity * v * b.diameter) / b.airViscosity;

/** q A = 1/2 rho A v^2, the force scale every coefficient multiplies. */
export const forceScale = (b: Ball, v: number) => 0.5 * b.airDensity * area(b) * v * v;

export const dragForce = (b: Ball, v: number, cd: number) => forceScale(b, v) * cd;

/** Spin parameter S = r omega / v */
export const spinParameter = (b: Ball, omega: number, v: number) => (v > 0 ? (radius(b) * Math.abs(omega)) / v : 0);

/** Saturating lift curve: slope liftSlope near S = 0, tends to liftMax. */
export const liftCoefficient = (b: Ball, S: number) =>
  b.liftMax > 0 ? b.liftMax * Math.tanh((b.liftSlope * S) / b.liftMax) : 0;

export const rpmToRad = (rpm: number) => (rpm * 2 * Math.PI) / 60;
