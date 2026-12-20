// A simplified two-sided boundary-layer model of swing.
// Sides are named from the bowler's view to a right-hander: off (+y) and leg (-y).
// It is NOT computational fluid dynamics. See the Go deeper notes for assumptions.

import { Ball, BL, DEG } from './constants';

export interface Surface {
  seamDeg: number; // + means the front of the seam points to the off side
  wear: number; // 0 new .. 1 heavily worn
  shine: number; // -1..1, + means the off side is polished, - means the leg side is
  tiltDeg: number; // spin axis tilt away from horizontal
}

export interface Side {
  roughness: number;
  trip: number; // seam trip strength 0..1
  transitionRe: number;
  turbulence: number; // 0 laminar .. 1 turbulent
  separationDeg: number;
}

export interface SwingState {
  off: Side;
  leg: Side;
  deltaDeg: number; // off separation minus leg separation
  cs: number; // side force coefficient, + towards off side
  cd: number;
}

const logistic = (x: number) => 1 / (1 + Math.exp(-x));
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** 0 at 0 degrees, 1 at the peak angle, fading beyond it. */
export function seamTrip(seamDeg: number): number {
  const x = Math.abs(seamDeg) / BL.seamPeakDeg;
  return x * Math.exp(1 - x);
}

/** Polishing removes at most this share of a side's wear: a shone old ball is still not new. */
const POLISH = 0.6;

export function sideRoughness(wear: number, shine: number) {
  return {
    off: clamp01(wear * (1 - POLISH * Math.max(shine, 0))),
    leg: clamp01(wear * (1 - POLISH * Math.max(-shine, 0))),
  };
}

function side(re: number, roughness: number, trip: number, ball: Ball): Side {
  const transitionRe = ball.reSmooth * (1 - BL.roughnessShift * roughness) * (1 - BL.seamShift * trip);
  const turbulence = logistic((re - transitionRe) / BL.transitionWidth);
  const disturbance = Math.max(roughness, trip);
  const thick = logistic((re - BL.thickenMid) / BL.thickenWidth);
  const turbulentSep = BL.phiTurbulent - BL.thickening * disturbance * thick;
  const separationDeg = BL.phiLaminar + turbulence * (turbulentSep - BL.phiLaminar);
  return { roughness, trip, transitionRe, turbulence, separationDeg };
}

export function swingState(ball: Ball, re: number, s: Surface): SwingState {
  const rough = sideRoughness(s.wear, s.shine);
  const trip = seamTrip(s.seamDeg) * Math.abs(Math.cos(s.tiltDeg * DEG));
  const off = side(re, rough.off, s.seamDeg > 0 ? trip : 0, ball);
  const leg = side(re, rough.leg, s.seamDeg < 0 ? trip : 0, ball);
  const deltaDeg = off.separationDeg - leg.separationDeg;
  const cs = (ball.swingGain * deltaDeg) / (BL.phiTurbulent - BL.phiLaminar);
  const mean = (off.turbulence + leg.turbulence) / 2;
  const cd = ball.cdLaminar + mean * (ball.cdTurbulent - ball.cdLaminar);
  return { off, leg, deltaDeg, cs, cd };
}
