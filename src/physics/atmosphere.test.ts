import { describe, expect, it } from 'vitest';
import { airDensity, flyInWeather, REFERENCE_WEATHER as ref, turbulenceIntensity, Weather } from './atmosphere';
import { DEFAULT_BALL as ball } from './constants';
import { DEFAULT_DELIVERY as d } from './trajectory';

const swing = (w: Weather) => flyInWeather(ball, d, w).swingDeviation;

describe('weather', () => {
  it('gives the textbook density of dry air at 15 C', () => {
    expect(airDensity({ ...ref, tempC: 15, humidity: 0 })).toBeCloseTo(1.225, 3);
  });
  it('humid air is slightly less dense than dry air', () => {
    const dry = airDensity({ ...ref, humidity: 0 });
    const wet = airDensity({ ...ref, humidity: 1 });
    expect(wet).toBeLessThan(dry);
    expect((dry - wet) / dry).toBeLessThan(0.015);
  });
  it('humidity alone barely moves the ball', () => {
    expect(Math.abs(swing({ ...ref, humidity: 1 }) - swing(ref))).toBeLessThan(0.02);
  });
  it('cloud only matters if the sunshine hypothesis is switched on', () => {
    expect(swing({ ...ref, cloud: 0, sunStirring: 0 })).toBe(swing(ref));
    expect(turbulenceIntensity({ ...ref, cloud: 0 })).toBeGreaterThan(turbulenceIntensity(ref));
    expect(swing({ ...ref, cloud: 0, sunStirring: 3 })).toBeLessThan(0.3 * swing(ref));
  });
  it('wind carries an unswung ball downwind and a tailwind shortens the flight', () => {
    const flat = { ...d, seamDeg: 0, wear: 0 };
    expect(flyInWeather(ball, flat, { ...ref, windSpeed: 4 }).lateral).toBeGreaterThan(0.02);
    const tail = flyInWeather(ball, flat, { ...ref, windSpeed: 6, windDeg: 0 });
    expect(tail.end.speed).toBeGreaterThan(flyInWeather(ball, flat, ref).end.speed);
  });
});
