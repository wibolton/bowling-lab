import { describe, expect, it } from 'vitest';
import { REFERENCE_WEATHER as w } from './atmosphere';
import { DEFAULT_BALL as ball } from './constants';
import { fullDelivery } from './delivery';
import { DEFAULT_PITCH as pitch, impact, ImpactInput, pitchSurface } from './pitch';
import { DEFAULT_DELIVERY as d, Vec3 } from './trajectory';

const base: ImpactInput = { v: [30, 0, -6], omega: [0, 0, 0], seamDeg: 0, tiltDeg: 0 };
const energy = (v: Vec3, om: Vec3) =>
  0.5 * ball.mass * Math.hypot(...v) ** 2 + 0.5 * 0.4 * ball.mass * (ball.diameter / 2) ** 2 * Math.hypot(...om) ** 2;

describe('pitch impact', () => {
  it('bounces upward, loses pace and never gains energy', () => {
    for (const spin of [-300, 0, 300]) {
      const input = { ...base, omega: [spin, spin, 0] as Vec3, seamDeg: 20 };
      const r = impact(ball, pitch, input);
      expect(r.v[2]).toBeGreaterThan(0);
      expect(r.speedKept).toBeLessThan(1);
      expect(energy(r.v, r.omega)).toBeLessThan(energy(input.v, input.omega));
    }
  });
  it('goes straight with no seam angle and no sidespin', () => {
    expect(impact(ball, pitch, base).v[1]).toBeCloseTo(0, 10);
  });
  it('seam movement mirrors with the seam, and vanishes when the ball lands on leather', () => {
    const a = impact(ball, pitch, { ...base, seamDeg: 20 }).deviationDeg;
    expect(a).toBeGreaterThan(0.3);
    expect(impact(ball, pitch, { ...base, seamDeg: -20 }).deviationDeg).toBeCloseTo(-a, 10);
    expect(Math.abs(impact(ball, pitch, { ...base, seamDeg: 20, tiltDeg: 45 }).deviationDeg)).toBeLessThan(0.01);
  });
  it('sidespin turns the ball', () => {
    expect(impact(ball, pitch, { ...base, omega: [200, 0, 0] }).v[1]).toBeLessThan(0);
  });
  it('a damp pitch is slower and grippier than a dry one', () => {
    const wet = pitchSurface({ ...pitch, moisture: 0.19 });
    const dry = pitchSurface(pitch);
    expect(wet.restitution).toBeLessThan(dry.restitution);
    expect(wet.friction).toBeGreaterThan(dry.friction);
  });
  it('a full delivery pitches, reaches the batter and repeats exactly', () => {
    const a = fullDelivery(ball, d, w, pitch);
    expect(a.bounce).not.toBeNull();
    expect(a.bounceAt![0]).toBeGreaterThan(8);
    expect(a.path.end.p[0]).toBeCloseTo(17.7, 1);
    expect(a.arrival.z).toBeGreaterThan(0.2);
    expect(a.arrival).toEqual(fullDelivery(ball, d, w, pitch).arrival);
  });
});
