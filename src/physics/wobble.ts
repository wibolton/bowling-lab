// A wobbling seam: the seam's axis and the spin axis do not line up, so the seam rocks once per revolution.
import { DEG } from './constants';
import type { Delivery } from './trajectory';

/** Seam angle and lean at time t, in degrees. */
export function seamAt(d: Delivery, t: number): { seamDeg: number; tiltDeg: number } {
  const size = d.wobbleDeg ?? 0;
  if (!size) return { seamDeg: d.seamDeg, tiltDeg: d.tiltDeg };
  const turn = 2 * Math.PI * (d.spinRpm / 60) * t + (d.wobblePhaseDeg ?? 0) * DEG;
  return { seamDeg: d.seamDeg + size * Math.sin(turn), tiltDeg: d.tiltDeg + size * Math.cos(turn) };
}
