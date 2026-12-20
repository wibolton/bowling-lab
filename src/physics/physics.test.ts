import { describe, expect, it } from 'vitest';
import { DEFAULT_BALL as ball, MPH, G } from './constants';
import { area, dragForce, liftCoefficient, reynolds, spinParameter } from './aero';
import { rk4Step } from './integrator';
import { seamTrip, swingState } from './swing';
import { DEFAULT_DELIVERY as base, simulate } from './trajectory';

const at = (mph: number) => reynolds(ball, mph * MPH);
const surface = { seamDeg: 20, wear: 0, shine: 0, tiltDeg: 0 };

describe('basic aerodynamics', () => {
  it('computes Reynolds number at 80 mph', () => {
    expect(at(80)).toBeCloseTo((1.2 * 35.7632 * 0.072) / 1.81e-5, 3);
  });
  it('drag follows one half rho Cd A v squared', () => {
    expect(dragForce(ball, 30, 0.5)).toBeCloseTo(0.5 * 1.2 * 0.5 * area(ball) * 900, 10);
    expect(dragForce(ball, 60, 0.5)).toBeCloseTo(4 * dragForce(ball, 30, 0.5), 10);
  });
  it('lift is linear at small spin and saturates', () => {
    expect(liftCoefficient(ball, 0.001)).toBeCloseTo(0.0006, 6);
    expect(liftCoefficient(ball, 50)).toBeCloseTo(ball.liftMax, 6);
    expect(spinParameter(ball, 100, 36)).toBeCloseTo(0.1, 10);
  });
});

describe('RK4', () => {
  it('reproduces drag-free projectile motion', () => {
    let y = [0, 10, 3, 4];
    for (let i = 0; i < 100; i++) y = rk4Step((s) => [s[2], s[3], 0, -G], y, 0, 0.01);
    expect(y[0]).toBeCloseTo(3, 10);
    expect(y[1]).toBeCloseTo(10 + 4 - G / 2, 10);
  });
});

describe('swing model', () => {
  it('seam trip is zero upright and peaks at 20 degrees', () => {
    expect(seamTrip(0)).toBe(0);
    expect(seamTrip(20)).toBeCloseTo(1, 10);
  });
  it('a symmetric ball has no side force', () => {
    expect(swingState(ball, at(80), { ...surface, seamDeg: 0, wear: 0.6 }).cs).toBe(0);
  });
  it('mirrors when the seam angle is mirrored', () => {
    const a = swingState(ball, at(75), surface).cs;
    const b = swingState(ball, at(75), { ...surface, seamDeg: -20 }).cs;
    expect(a).toBeGreaterThan(0);
    expect(b).toBeCloseTo(-a, 10);
  });
  it('new ball reverses at very high speed', () => {
    expect(swingState(ball, at(70), surface).cs).toBeGreaterThan(0);
    expect(swingState(ball, at(105), surface).cs).toBeLessThan(0);
  });
  it('a polished side attracts the ball only in the reverse regime', () => {
    const worn = { seamDeg: 0, wear: 0.9, shine: 1, tiltDeg: 0 }; // off side polished
    expect(swingState(ball, at(68), worn).cs).toBeLessThan(0);
    expect(swingState(ball, at(92), worn).cs).toBeGreaterThan(0);
  });
});

describe('trajectory', () => {
  it('is deterministic', () => {
    expect(simulate(ball, base).end.p).toEqual(simulate(ball, base).end.p);
  });
  it('is converged with respect to time step', () => {
    const a = simulate(ball, base, { dt: 0.002 }).end.p;
    const b = simulate(ball, base, { dt: 0.0005 }).end.p;
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 3));
  });
  it('outswing goes to the off side by a plausible amount', () => {
    const f = simulate(ball, base);
    expect(f.swingDeviation).toBeGreaterThan(0.2);
    expect(f.swingDeviation).toBeLessThan(1.2);
  });
  it('pure backspin gives lift and no sideways Magnus force', () => {
    const d = { ...base, seamDeg: 0, spinRpm: 2000, elevationDeg: 0 };
    const spun = simulate(ball, d);
    const unspun = simulate(ball, { ...d, spinRpm: 0 });
    expect(spun.magnusDeviation).toBeCloseTo(0, 6);
    expect(spun.end.p[2]).toBeGreaterThan(unspun.end.p[2]);
  });
  it('ball slows down and faster balls arrive sooner', () => {
    const slow = simulate(ball, base);
    const fast = simulate(ball, { ...base, speedMph: 90 });
    expect(slow.end.speed).toBeLessThan(slow.samples[0].speed);
    expect(fast.end.t).toBeLessThan(slow.end.t);
  });
});
