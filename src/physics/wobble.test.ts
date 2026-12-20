import { describe, expect, it } from 'vitest';
import { REFERENCE_WEATHER } from './atmosphere';
import { DEFAULT_BALL } from './constants';
import { fullDelivery, turnOffPitch } from './delivery';
import { DEFAULT_PITCH } from './pitch';
import { DEFAULT_DELIVERY, Delivery, simulate } from './trajectory';
import { seamAt } from './wobble';

const d: Delivery = { ...DEFAULT_DELIVERY, seamDeg: 5 };

describe('wobble seam', () => {
  it('leaves a steady seam alone', () => {
    expect(seamAt(d, 0.3)).toEqual({ seamDeg: 5, tiltDeg: 0 });
  });
  it('rocks once per turn of the ball', () => {
    const w = { ...d, wobbleDeg: 20, spinRpm: 600 };
    expect(seamAt(w, 0.025).seamDeg).toBeCloseTo(25);
    expect(seamAt(w, 0.1).seamDeg).toBeCloseTo(5);
  });
  it('swings less when the seam rocks either side of straight', () => {
    const steady = simulate(DEFAULT_BALL, d).swingDeviation;
    const rocking = simulate(DEFAULT_BALL, { ...d, wobbleDeg: 25 }).swingDeviation;
    expect(Math.abs(rocking)).toBeLessThan(0.6 * Math.abs(steady));
  });
  it('gives the same turn from the quick calculation as from the full one', () => {
    const w = { ...d, wobbleDeg: 15, wobblePhaseDeg: 130 };
    expect(turnOffPitch(DEFAULT_BALL, w, REFERENCE_WEATHER, DEFAULT_PITCH)).toBeCloseTo(
      fullDelivery(DEFAULT_BALL, w, REFERENCE_WEATHER, DEFAULT_PITCH).bounce!.deviationDeg,
      8,
    );
  });
  it('comes off the pitch differently depending on where in the rock it lands', () => {
    const moves = [0, 90, 180, 270].map(
      (wobblePhaseDeg) => fullDelivery(DEFAULT_BALL, { ...d, seamDeg: 0, wobbleDeg: 15, wobblePhaseDeg }, REFERENCE_WEATHER, DEFAULT_PITCH).bounce!.deviationDeg,
    );
    console.info(moves.map((m) => m.toFixed(2)).join(' '));
    expect(Math.max(...moves)).toBeGreaterThan(0.1);
    expect(Math.min(...moves)).toBeLessThan(-0.1);
  });
});
