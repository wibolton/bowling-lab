// The end-of-story challenge: does this delivery swing, land on a length and hit the top of off?
import { Weather } from './atmosphere';
import { OVERCAST_AIR } from './challengeWeather';
import { Ball, DEFAULT_BALL } from './constants';
import { fullDelivery } from './delivery';
import { DEFAULT_PITCH, Pitch } from './pitch';
import { Delivery, FLIGHT_DISTANCE, Flight } from './trajectory';

const STUMPS = FLIGHT_DISTANCE + 1.22; // the popping crease is 1.22 m in front of the stumps

export function challenge(d: Delivery, ball: Ball = DEFAULT_BALL, weather: Weather = OVERCAST_AIR, pitch: Pitch = DEFAULT_PITCH) {
  const full = fullDelivery(ball, d, weather, pitch);
  // carry the last direction of travel on to the stumps
  const s = full.path.samples;
  const last = s[s.length - 1];
  const prev = s[s.length - 2];
  const k = (STUMPS - last.p[0]) / (last.p[0] - prev.p[0] || 1);
  const atStumps = {
    y: last.p[1] + k * (last.p[1] - prev.p[1]),
    // a ball that has already died is rolling, not below ground
    z: Math.max(ball.diameter / 2, last.p[2] + k * (last.p[2] - prev.p[2])),
  };
  const pitchAt = full.bounceAt ? full.bounceAt[0] : null;
  // the drawn flight runs on past the crease, so the ball can be seen reaching the stumps
  const end = { ...last, t: last.t + Math.max(0, k) * (last.t - prev.t), p: [STUMPS, atStumps.y, atStumps.z] as typeof last.p };
  const flight: Flight = { ...full.path, samples: [...s, end], end };
  return {
    full,
    flight,
    atStumps,
    pitchAt,
    swing: full.before.swingDeviation,
    goodLength: pitchAt !== null && pitchAt >= 12 && pitchAt <= 15,
    // off stump is 5 to 15 cm from the middle allowing for the ball's size; "top" is the upper part of the stump
    topOfOff: atStumps.y >= 0.05 && atStumps.y <= 0.15 && atStumps.z >= 0.5 && atStumps.z <= 0.75,
    hitsStumps: Math.abs(atStumps.y) <= 0.15 && atStumps.z <= 0.75,
  };
}
