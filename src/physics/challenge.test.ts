import { describe, expect, it } from 'vitest';
import { challenge } from './challenge';
import { DEFAULT_DELIVERY } from './trajectory';

describe('bowling challenge', () => {
  it('can be won within the slider ranges, but not by the starting settings', () => {
    const start = challenge({ ...DEFAULT_DELIVERY, seamDeg: 0 });
    expect(start.swing >= 0.15 && start.goodLength && start.topOfOff).toBe(false);
    let wins = 0;
    let example = '';
    for (let speedMph = 66; speedMph <= 84; speedMph += 9)
      for (let elevationDeg = -5.5; elevationDeg <= -3; elevationDeg += 0.5)
        for (let lineDeg = -2.2; lineDeg <= -1; lineDeg += 0.2) {
          const r = challenge({ ...DEFAULT_DELIVERY, speedMph, elevationDeg, lineDeg, seamDeg: 20 });
          if (r.swing >= 0.15 && r.goodLength && r.topOfOff) {
            wins++;
            example = `${speedMph} mph, release ${elevationDeg.toFixed(1)}, line ${lineDeg.toFixed(1)}, pitch ${r.pitchAt!.toFixed(1)}`;
          }
        }
    console.info(`wins=${wins} ${example}`);
    expect(wins).toBeGreaterThan(0);
  });
});
