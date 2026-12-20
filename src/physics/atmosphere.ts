// Air properties from the weather, and the (much less certain) effect of turbulent air.
import { Ball, DEG } from './constants';
import { Delivery, Flight, simulate, SimOptions } from './trajectory';

export interface Weather {
  tempC: number;
  humidity: number; // relative, 0..1
  pressure: number; // Pa
  cloud: number; // fraction of sky covered, 0..1
  sunStirring: number; // HYPOTHESIS: turbulence (%) added by full sunshine; 0 rejects the idea
  windSpeed: number; // m/s
  windDeg: number; // direction blown towards: 0 = down the pitch, 90 = towards off
}

export const REFERENCE_WEATHER: Weather = { tempC: 20, humidity: 0.4, pressure: 101325, cloud: 1, sunStirring: 2, windSpeed: 0, windDeg: 90 };

/** Saturation vapour pressure over water (Tetens formula), Pa. */
export const saturationPressure = (tempC: number) => 610.78 * Math.exp((17.27 * tempC) / (tempC + 237.3));

/** Ideal-gas mixture of dry air and water vapour, kg/m^3. */
export function airDensity(w: Pick<Weather, 'tempC' | 'humidity' | 'pressure'>): number {
  const T = w.tempC + 273.15;
  const vapour = w.humidity * saturationPressure(w.tempC);
  return (w.pressure - vapour) / (287.05 * T) + vapour / (461.5 * T);
}

/** Sutherland's law for dry air; the effect of humidity on viscosity is neglected. */
export function airViscosity(tempC: number): number {
  const T = tempC + 273.15;
  return (1.458e-6 * T ** 1.5) / (T + 110.4);
}

/**
 * Turbulence intensity (%) at the ball. Entirely a model assumption: a quiet background,
 * a little from wind over the ground, and a sunshine term the user controls.
 */
export function turbulenceIntensity(w: Weather): number {
  return 0.4 + 0.08 * w.windSpeed + w.sunStirring * (1 - w.cloud);
}

/**
 * Turbulent air makes the boundary layer transition earlier. Our fit: nothing below 0.5 %,
 * and by 2.5 % a new ball's smooth side transitions near Re = 1.1e5, the level at which
 * wind-tunnel grid tests stop seeing conventional swing. The shape between is assumed.
 */
export function turbulenceFactor(intensity: number): number {
  const x = Math.min(1, Math.max(0, (intensity - 0.5) / 2));
  return 1 - 0.48 * x * x * (3 - 2 * x);
}

export function ballInWeather(ball: Ball, w: Weather): Ball {
  return {
    ...ball,
    airDensity: airDensity(w),
    airViscosity: airViscosity(w.tempC),
    reSmooth: ball.reSmooth * turbulenceFactor(turbulenceIntensity(w)),
  };
}

export function deliveryInWeather(d: Delivery, w: Weather): Delivery {
  return {
    ...d,
    tailwind: w.windSpeed * Math.cos(w.windDeg * DEG),
    crosswind: w.windSpeed * Math.sin(w.windDeg * DEG),
  };
}

export const flyInWeather = (ball: Ball, d: Delivery, w: Weather, o: SimOptions = {}): Flight =>
  simulate(ballInWeather(ball, w), deliveryInWeather(d, w), o);
