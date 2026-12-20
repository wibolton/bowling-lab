// The last chapter's story: build the delivery term by term, watch one go by, then bowl one.
import { usePlayer } from '../motion';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { flyInWeather } from '../physics/atmosphere';
import { DEFAULT_BALL as ball } from '../physics/constants';
import { Challenge } from './Challenge';
import { fullDelivery } from '../physics/delivery';
import { DEFAULT_PITCH } from '../physics/pitch';
import { DEFAULT_DELIVERY, Flight, positionAt, simulate } from '../physics/trajectory';
import { Scene } from '../story';
import { Plot } from './Plot';
import { SideView } from './SideView';
import { Dial, Tex } from './ui';
import { OVERCAST_AIR } from '../physics/challengeWeather';
import { seamAt } from '../physics/wobble';

const d = DEFAULT_DELIVERY;
// the same ball with a seam that rocks; this release lands with the seam pointing the other way
const wobbly = { ...d, wobbleDeg: 30, wobblePhaseDeg: 315 };
const swingCm = (x: typeof d) => Math.abs(fullDelivery(ball, x, OVERCAST_AIR, DEFAULT_PITCH).before.swingDeviation * 100).toFixed(0);
const turnOff = (x: typeof d) => {
  const deg = fullDelivery(ball, x, OVERCAST_AIR, DEFAULT_PITCH).bounce?.deviationDeg ?? 0;
  return `${Math.abs(deg).toFixed(1)}° to ${deg >= 0 ? 'off' : 'leg'}`;
};
const noAir = { ...ball, cdLaminar: 0, cdTurbulent: 0 };
const plan = (f: Flight) => f.samples.map((s) => [s.p[0], s.p[1] * 100] as [number, number]);

const STAGES = [
  { name: 'Gravity', tex: String.raw`m\mathbf g`, say: 'A plain arc, dead straight seen from above.', fly: () => simulate(noAir, d, { swing: false, magnus: false }) },
  { name: 'Air', tex: String.raw`\mathbf F_D`, say: 'Drag takes pace off, so it arrives a little later and lands a little shorter. Still straight.', fly: () => simulate(ball, d, { swing: false, magnus: false }) },
  { name: 'Seam', tex: String.raw`\mathbf F_S`, say: 'Now it bends. The two sides let go of the air at different places.', fly: () => simulate(ball, d, { magnus: false }) },
  { name: 'Spin', tex: String.raw`\mathbf F_M`, say: 'Backspin holds it up slightly, so it carries further. Its main job is keeping the seam steady.', fly: () => simulate(ball, d) },
  { name: 'Sky', tex: '', say: 'A cool, humid, overcast day. The path hardly changes: air density is not where the big effect is.', fly: () => flyInWeather(ball, d, OVERCAST_AIR) },
  { name: 'Pitch', tex: String.raw`\mathbf J`, say: 'It lands, loses pace and turns off the seam. That is the whole delivery.', fly: () => fullDelivery(ball, d, OVERCAST_AIR, DEFAULT_PITCH).path },
  { name: 'Wobble', tex: '', say: `No new force, but the seam now rocks as it flies. It swings ${swingCm(wobbly)} cm instead of ${swingCm(d)} cm, and off the pitch it turns ${turnOff(wobbly)} instead of ${turnOff(d)}.`, fly: () => fullDelivery(ball, wobbly, OVERCAST_AIR, DEFAULT_PITCH).path },
];

function Build() {
  const [stage, setStage] = useState(0);
  const flights = useMemo(() => STAGES.map((s) => s.fly()), []);
  const now = flights[stage];
  const before = flights[Math.max(0, stage - 1)];
  const on = (i: number) => (stage >= i ? '#f3ead8' : '#4a5378');
  const term = (i: number) => String.raw`{\color{${on(i)}}${STAGES[i].tex}}`;
  return (
    <Scene n={1} title="Build the delivery, one force at a time" text={<>
      <p>Press the buttons in order. Gold is the path now; grey is how it looked one step earlier.</p>
      <Tex block>{String.raw`m\mathbf a=${term(0)}{\color{${on(1)}}+}${term(1)}{\color{${on(2)}}+}${term(2)}{\color{${on(3)}}+}${term(3)}`}</Tex>
      <Tex block>{String.raw`{\color{${on(5)}}\text{then at the pitch: }m\,\Delta\mathbf v=\mathbf J}`}</Tex>
      {STAGES[stage].name === 'Wobble' && <Tex block>{String.raw`\mathbf F_S \text{ and } \mathbf J \text{ now follow } \theta(t)=\theta_0+W\sin(2\pi nt+\varphi)`}</Tex>}
      <p><b>{STAGES[stage].name}:</b> {STAGES[stage].say}</p>
    </>}>
      <SideView time={now.end.t} arcs={[{ flight: before, color: '#8a8fa8', label: 'one step earlier', dashed: true }, { flight: now, color: '#e8b04b', label: 'now' }]} />
      <div className="terms">
        {STAGES.map((s, i) => (
          <button key={s.name} className="key" aria-pressed={stage === i} onClick={() => setStage(i)}>{i ? '+ ' : ''}{s.name}</button>
        ))}
      </div>
      <Plot series={[{ points: plan(before), color: '#8a8fa8', dashed: true }, { points: plan(now), color: '#e8b04b' }]} xLabel="distance (m), seen from above" yLabel="sideways (cm), + off" includeZero minSpan={60} />
    </Scene>
  );
}

function Follow() {
  const [rocking, setRocking] = useState(false);
  const bowled = rocking ? wobbly : d;
  const full = useMemo(() => fullDelivery(ball, bowled, OVERCAST_AIR, DEFAULT_PITCH), [bowled]);
  const steady = useMemo(() => fullDelivery(ball, d, OVERCAST_AIR, DEFAULT_PITCH).path, []);
  const end = full.arrival.t;
  const [t, setT] = useState(0);
  const [playing, setPlaying] = usePlayer(false);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let last = performance.now();
    const tick = (time: number) => {
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      setT((x) => (x >= end ? 0 : Math.min(end, x + dt * 0.1)));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, end]);

  const s = positionAt(full.path, t);
  const landing = full.before.end.t;
  const n = (v: number[]) => Math.hypot(...v).toFixed(2);
  const phase =
    t < 0.04 ? { name: 'Release', link: '/flight', chapter: 'the flight', say: `The hand sets everything: ${d.speedMph} mph, the seam angled ${d.seamDeg}°, ${d.spinRpm} rpm of backspin.${rocking ? ` It is also rocking ${wobbly.wobbleDeg}° each side.` : ''}` }
    : t < landing - 0.01 ? { name: 'In the air', link: '/swing', chapter: 'the seam', say: `Gravity ${n(s.forces.gravity)} N, drag ${n(s.forces.drag)} N, swing ${n(s.forces.swing)} N, spin ${n(s.forces.magnus)} N.${rocking ? ` The seam is at ${seamAt(wobbly, t).seamDeg.toFixed(0)}° right now.` : ''}` }
    : t < landing + 0.015 && full.bounce ? { name: 'On the pitch', link: '/seam', chapter: 'the pitch', say: `It keeps ${(full.bounce.speedKept * 100).toFixed(0)}% of its speed and turns ${full.bounce.deviationDeg.toFixed(1)}° off the seam.` }
    : { name: 'Off the pitch', link: '/seam', chapter: 'the pitch', say: 'The air is at work again, but there is very little time left for it, or for the batter.' };

  return (
    <Scene n={2} title="Follow one ball to the batter" text={<>
      <p>Drag the time slider, or press play, and see which idea is in charge at each moment. The whole thing lasts {end.toFixed(2)} s.</p>
      <p><b>{phase.name}.</b> {phase.say}</p>
      <p><Link to={phase.link}>Go back to {phase.chapter} &rarr;</Link></p>
    </>}>
      <SideView time={t} arcs={[{ flight: full.path, color: '#e8b04b', label: 'one delivery' }]} />
      <div className="terms">
        <button className="key" aria-pressed={!rocking} onClick={() => setRocking(false)}>Steady seam</button>
        <button className="key" aria-pressed={rocking} onClick={() => setRocking(true)}>Wobble seam</button>
      </div>
      <Dial label="Moment in the delivery" value={t} min={0} max={end} step={0.002} onChange={(x) => { setPlaying(false); setT(x); }} format={(x) => `${x.toFixed(3)} s`} />
      <div className="terms">
        <button className="key" aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play in slow motion'}</button>
      </div>
      <Plot series={[...(rocking ? [{ points: plan(steady), color: '#8a8fa8', dashed: true, label: 'steady seam' }] : []), { points: plan(full.path), color: '#e8b04b', label: rocking ? 'wobble seam' : undefined }]} xLabel="distance (m), seen from above" yLabel="sideways (cm), + off" includeZero minSpan={60} marker={[{ x: s.p[0], y: s.p[1] * 100, color: '#ff6b6b' }]} />
    </Scene>
  );
}

export function Finale() {
  return (
    <>
      <Build />
      <Follow />
      <Challenge />
    </>
  );
}
