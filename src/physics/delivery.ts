// The whole delivery: flight, bounce, flight again.
import { ballInWeather, deliveryInWeather, Weather } from './atmosphere';
import { Ball } from './constants';
import { seamAt } from './wobble';
import { impact, ImpactResult, Pitch } from './pitch';
import { rpmToRad } from './aero';
import { Delivery, firstLeg, Flight, FLIGHT_DISTANCE, simulate, spinAxis, Vec3 } from './trajectory';

export interface FullDelivery {
  path: Flight; // both legs joined, for drawing
  before: Flight;
  bounce: ImpactResult | null;
  bounceAt: Vec3 | null;
  arrival: { y: number; z: number; t: number; speed: number };
  seamMovement: number; // m of sideways change at the batter caused by the seam
}

function run(ball: Ball, d: Delivery, pitch: Pitch, seam: boolean) {
  const before = simulate(ball, d);
  if (!before.pitched) return { before, bounce: null, after: null };
  const omega = spinAxis(d.seamDeg, d.tiltDeg).map((c) => c * rpmToRad(d.spinRpm)) as Vec3;
  // A ball tilted far enough never touches its seam, so 90 degrees switches the seam term off.
  const landed = seamAt(d, before.end.t);
  const bounce = impact(ball, pitch, { v: before.end.v, omega, seamDeg: landed.seamDeg, tiltDeg: seam ? landed.tiltDeg : 90 });
  const after = simulate(ball, { ...d, omega: bounce.omega }, {
    start: { p: before.end.p, v: bounce.v, t: before.end.t },
    distance: FLIGHT_DISTANCE,
  });
  return { before, bounce, after };
}

/** Only the change of direction at the bounce, in degrees: cheap enough to plot many deliveries. */
export function turnOffPitch(ball: Ball, d: Delivery, w: Weather, pitch: Pitch): number {
  const b = ballInWeather(ball, w);
  const dw = deliveryInWeather(d, w);
  const before = firstLeg(b, dw);
  if (!before.pitched) return 0;
  const omega = spinAxis(dw.seamDeg, dw.tiltDeg).map((c) => c * rpmToRad(dw.spinRpm)) as Vec3;
  const landed = seamAt(dw, before.end.t);
  return impact(b, pitch, { v: before.end.v, omega, seamDeg: landed.seamDeg, tiltDeg: landed.tiltDeg }).deviationDeg;
}

export function fullDelivery(ball: Ball, d: Delivery, w: Weather, pitch: Pitch): FullDelivery {
  const b = ballInWeather(ball, w);
  const dw = deliveryInWeather(d, w);
  const main = run(b, dw, pitch, true);
  const last = main.after ?? main.before;
  const samples = main.after ? [...main.before.samples, ...main.after.samples] : main.before.samples;
  const noSeam = main.after ? run(b, dw, pitch, false).after! : last;
  return {
    path: { ...main.before, samples, end: last.end, lateral: last.end.p[1] },
    before: main.before,
    bounce: main.bounce,
    bounceAt: main.bounce ? main.before.end.p : null,
    arrival: { y: last.end.p[1], z: last.end.p[2], t: last.end.t, speed: last.end.speed },
    seamMovement: last.end.p[1] - noSeam.end.p[1],
  };
}
