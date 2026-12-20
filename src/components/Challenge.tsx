// Bowl the perfect outswinger: every setting in the site, and the ball bowled on a loop.
import { usePlayer } from '../motion';
import { useEffect, useMemo, useState } from 'react';
import { Weather } from '../physics/atmosphere';
import { challenge } from '../physics/challenge';
import { OVERCAST_AIR } from '../physics/challengeWeather';
import { DEFAULT_BALL, MPH } from '../physics/constants';
import { DEFAULT_PITCH, Pitch } from '../physics/pitch';
import { DEFAULT_DELIVERY, Delivery } from '../physics/trajectory';
import { PitchDials } from './PitchDials';
import { CameraName, PitchView } from './Scenes';
import { Dial } from './ui';
import { WeatherDials } from './WeatherPanel';

const START: Delivery = { ...DEFAULT_DELIVERY, seamDeg: 0 };
const MENUS = ['Bowler', 'Seam and spin', 'Ball', 'Weather', 'Pitch'] as const;
const CAMERAS: [CameraName, string][] = [['arm', 'Behind the arm'], ['stumps', 'Behind the stumps'], ['above', 'From above'], ['side', 'Side on']];
const signed = (v: number, dp = 0) => `${v > 0 ? '+' : ''}${v.toFixed(dp)}`;

export function Challenge() {
  const [d, setD] = useState<Delivery>(START);
  const [weather, setWeather] = useState<Weather>(OVERCAST_AIR);
  const [pitch, setPitch] = useState<Pitch>(DEFAULT_PITCH);
  const [menu, setMenu] = useState<(typeof MENUS)[number]>('Bowler');
  const [camera, setCamera] = useState<CameraName>('arm');
  const [playing, setPlaying] = usePlayer(true);
  const [time, setTime] = useState(0);
  const set = (p: Partial<Delivery>) => setD((old) => ({ ...old, ...p }));

  const r = useMemo(() => challenge(d, DEFAULT_BALL, weather, pitch), [d, weather, pitch]);
  const duration = r.flight.end.t;

  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      // quarter speed, holding at the stumps for a moment before bowling again
      setTime((t) => (t > duration + 0.3 ? 0 : t + dt * 0.25));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, duration]);

  const at = Math.min(time, duration);
  const arrived = at >= duration - 0.002;
  const wicket = r.swing >= 0.15 && r.goodLength && r.topOfOff;
  const goal = (ok: boolean, text: string, value: string) => (
    <li className={ok ? 'met' : ''}>
      <span aria-hidden="true">{ok ? '✓' : '○'}</span> {text} <em>{value}</em>
      <span className="sr">{ok ? ' met' : ' not yet met'}</span>
    </li>
  );

  return (
    <div className="scene">
      <div className="scene-text">
        <span className="scene-n">3</span>
        <h2>Now bowl the perfect outswinger</h2>
        <p>Use everything. Meet all three at once, to a right-hander. You start on an overcast day with a nearly new ball, and every setting is yours to change.</p>
        <ul className="goals">
          {goal(r.swing >= 0.15, 'Swing at least 15 cm towards off', `${(r.swing * 100).toFixed(0)} cm`)}
          {goal(r.goodLength, 'Pitch it on a good length (12 to 15 m from release)', r.pitchAt === null ? 'full toss' : `${r.pitchAt.toFixed(1)} m`)}
          {goal(r.topOfOff, 'Hit the top of off stump', `${Math.abs(r.atStumps.y * 100).toFixed(0)} cm ${r.atStumps.y >= 0 ? 'off' : 'leg'} of middle, ${(r.atStumps.z * 100).toFixed(0)} cm high`)}
        </ul>
        {wicket && <p><b>That is a wicket.</b></p>}
        <p className="note">Speed {(r.full.arrival.speed / MPH).toFixed(0)} mph at the batter. The stumps are 71 cm high; off stump is about 10 cm from the middle.</p>
      </div>

      <div className="see">
        <div className="viewport">
          <div className="hud">
            {CAMERAS.map(([id, name]) => (
              <button key={id} className="key" aria-pressed={camera === id} onClick={() => setCamera(id)}>{name}</button>
            ))}
          </div>
          <PitchView tracked={[{ flight: r.flight, delivery: d, color: '#e8b04b' }]} time={at} camera={camera} exaggerate={1} />
          <div className="legend">
            <span role="status">{arrived ? (wicket ? 'Top of off. Out!' : r.hitsStumps ? 'Hits the stumps' : 'Misses the stumps') : 'Slow motion, ball drawn oversize'}</span>
          </div>
        </div>
        <div className="transport">
          <button className="key" onClick={() => { setTime(0); setPlaying(true); }}>Bowl again</button>
          <button className="key" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
          <input type="range" aria-label="Moment in the delivery" min={0} max={duration} step={0.001} value={at} onChange={(e) => { setPlaying(false); setTime(Number(e.target.value)); }} />
        </div>

        <div className="terms" role="group" aria-label="Settings menus">
          {MENUS.map((m) => (
            <button key={m} className="key" aria-pressed={menu === m} onClick={() => setMenu(m)}>{m}</button>
          ))}
          <button className="key" onClick={() => { setD(START); setWeather(OVERCAST_AIR); setPitch(DEFAULT_PITCH); }}>Reset all</button>
        </div>
        <div className="scene-dials menu-panel" key={menu}>
          {menu === 'Bowler' && <>
            <Dial label="Bowling speed" value={d.speedMph} min={50} max={100} step={1} onChange={(speedMph) => set({ speedMph })} format={(v) => `${v} mph`} />
            <Dial label="Release angle" value={d.elevationDeg} min={-8} max={4} step={0.1} onChange={(elevationDeg) => set({ elevationDeg })} format={(v) => `${signed(v, 1)}°`} />
            <Dial label="Initial line" value={d.lineDeg} min={-4} max={4} step={0.1} onChange={(lineDeg) => set({ lineDeg })} format={(v) => `${signed(v, 1)}°`} />
            <Dial label="Release height" value={d.releaseHeight} min={1.6} max={2.6} step={0.05} onChange={(releaseHeight) => set({ releaseHeight })} format={(v) => `${v.toFixed(2)} m`} />
          </>}
          {menu === 'Seam and spin' && <>
            <Dial label="Seam angle" value={d.seamDeg} min={-45} max={45} step={1} onChange={(seamDeg) => set({ seamDeg })} format={(v) => `${signed(v)}°`} hint="+ points to off, − points to leg" />
            <Dial label="Seam lean" value={d.tiltDeg} min={-60} max={60} step={1} onChange={(tiltDeg) => set({ tiltDeg })} format={(v) => `${signed(v)}°`} />
            <Dial label="Wobble size" value={d.wobbleDeg ?? 0} min={0} max={40} step={1} onChange={(wobbleDeg) => set({ wobbleDeg })} format={(v) => (v === 0 ? 'none' : `${v}° each way`)} />
            <Dial label="Timing of the rock" value={d.wobblePhaseDeg ?? 0} min={0} max={360} step={5} onChange={(wobblePhaseDeg) => set({ wobblePhaseDeg })} format={(v) => `${v}°`} />
            <Dial label="Spin rate" value={d.spinRpm} min={0} max={2500} step={50} onChange={(spinRpm) => set({ spinRpm })} format={(v) => `${v} rpm`} />
          </>}
          {menu === 'Ball' && <>
            <Dial label="Ball wear" value={d.wear} min={0} max={1} step={0.05} onChange={(wear) => set({ wear })} format={(v) => v.toFixed(2)} />
            <Dial label="Shine asymmetry" value={d.shine} min={-1} max={1} step={0.05} onChange={(shine) => set({ shine })} format={(v) => (v === 0 ? 'even' : `${v > 0 ? 'off' : 'leg'} side ${Math.round(Math.abs(v) * 100)}%`)} />
          </>}
          {menu === 'Weather' && <>
            <Dial label="The hypothesis: turbulence added by full sunshine" value={weather.sunStirring} min={0} max={3} step={0.1} onChange={(sunStirring) => setWeather((old) => ({ ...old, sunStirring }))} format={(v) => (v === 0 ? 'none' : `+${v.toFixed(1)}%`)} />
            <WeatherDials w={weather} set={(p) => setWeather((old) => ({ ...old, ...p }))} />
          </>}
          {menu === 'Pitch' && <PitchDials p={pitch} set={(p) => setPitch((old) => ({ ...old, ...p }))} />}
        </div>
      </div>
    </div>
  );
}
