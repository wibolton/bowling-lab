// The "why" pictures: how a crooked wake pushes the ball, how a push becomes a bend, and why spin pushes.
import { Moving } from '../motion';
import { useState } from 'react';
import { forceScale, liftCoefficient, reynolds, rpmToRad, spinParameter } from '../physics/aero';
import { DEFAULT_BALL as ball, DEG, MPH } from '../physics/constants';
import { swingState } from '../physics/swing';
import { DEFAULT_DELIVERY, positionAt, simulate } from '../physics/trajectory';
import { Scene, useClock } from '../story';
import { Plot } from './Plot';
import { Dial, Tex } from './ui';

const range = (a: number, b: number, n = 41) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

/** Air comes in from the top; `bend` degrees is how far the wake is thrown to the right. */
function Wake({ bend, label, force, spin, side }: { bend: number; label: [string, string]; force: number; spin?: number; side?: boolean }) {
  const dx = Math.sin(bend * DEG) * 110;
  const dy = Math.cos(bend * DEG) * 110;
  const push = -Math.sign(bend) * Math.min(95, Math.abs(force) * 180);
  return (
    <svg className="flow" viewBox="0 0 360 270" role="img" aria-label="Air thrown one way, ball pushed the other">
      <g transform={side ? 'rotate(90 180 135)' : undefined}>
      {[-70, -46, 46, 70].map((o) => (
        <path key={o} className="stream" fill="none" stroke="var(--sky)" strokeWidth={2.5} d={`M ${180 + o} 0 L ${180 + o} 75 Q ${180 + o * 1.15} 135 ${180 + o * 0.5 + dx} ${135 + dy}`} />
      ))}
      <circle cx={180} cy={110} r={36} fill="var(--red)" />
      {spin !== undefined && spin > 0 && (
        <g>
          <path d="M 180 85 A 25 25 0 1 0 205 110" fill="none" stroke="#f3ead8" strokeWidth={3} />
          <polygon points="205,101 198,114 212,114" fill="#f3ead8" />
          <Moving><animateTransform attributeName="transform" type="rotate" from="360 180 110" to="0 180 110" dur={`${(1200 / spin).toFixed(2)}s`} repeatCount="indefinite" /></Moving>
        </g>
      )}
      {Math.abs(push) > 3 && (
        <g>
          <line x1={180} y1={110} x2={180 + push} y2={110} stroke="#7fc79a" strokeWidth={8} />
          <polygon points={`${180 + push + Math.sign(push) * 14},110 ${180 + push},${99} ${180 + push},${121}`} fill="#7fc79a" />
        </g>
      )}
      </g>
      <text x={side ? 180 : 4} y={14} textAnchor={side ? 'middle' : 'start'}>{label[0]}</text>
      <text x={side ? 180 : 356} y={side ? 248 : 14} textAnchor={side ? 'middle' : 'end'}>{label[1]}</text>
      {side && <text x={356} y={135} textAnchor="end">ball moving &#8594;</text>}
      <text x={180} y={266} textAnchor="middle">green: push on the ball · blue: the air</text>
    </svg>
  );
}

export function WakeScene({ n }: { n: number }) {
  const [seamDeg, setSeam] = useState(20);
  const state = (a: number) => swingState(ball, reynolds(ball, 75 * MPH), { seamDeg: a, wear: 0.05, shine: 0, tiltDeg: 0 });
  const s = state(seamDeg);
  const force = forceScale(ball, 75 * MPH) * s.cs;
  return (
    <Scene n={n} title="Why does that push the ball at all?" text={<>
      <p>Air follows the side that it clings to, and leaves the back of the ball still heading the way that side curved it. So one side clinging longer <b>throws the wake sideways</b>.</p>
      <p>To throw air one way, the ball must push on it. The air pushes back just as hard the other way (Newton’s third law). That push is the swing force.</p>
    </>}>
      <Dial label="Seam angle" value={seamDeg} min={-30} max={30} step={1} onChange={setSeam} format={(v) => `${v}°`} />
      {/* positive cs pushes the ball to off (left), so the air goes right */}
      <Wake bend={s.deltaDeg * 0.9} label={['OFF', 'LEG']} force={force} />
      <p className="note">The off side lets go at {s.off.separationDeg.toFixed(0)}°, the leg side at {s.leg.separationDeg.toFixed(0)}°. Force: {Math.abs(force).toFixed(2)} N {force > 0.005 ? 'to off' : force < -0.005 ? 'to leg' : ''}, at 75 mph.</p>
      <p className="note"><b>Why the graph goes flat:</b> wind-tunnel tests find real balls swing most with the seam somewhere around 10° to 20°, depending on the test, but ours reaches full strength by about 10°. The model only asks whether the air on each side is orderly or churning. Once the seam has set one side churning, tilting it further cannot make it more so. On a real ball the change is gradual and uneven around the ring of stitches, so the angle goes on mattering.</p>
      <Plot series={[{ points: range(-30, 30, 61).map((a) => [a, forceScale(ball, 75 * MPH) * state(a).cs] as [number, number]), color: '#7fc79a' }]} xLabel="seam angle (°)" yLabel="side force (N), + off" includeZero marker={[{ x: seamDeg, y: force, color: '#ff6b6b' }]} onX={(x) => setSeam(Math.round(x))} />
    </Scene>
  );
}

export function BendScene({ n }: { n: number }) {
  const [mph, setMph] = useState(75);
  const [seamDeg, setSeam] = useState(20);
  const flight = simulate(ball, { ...DEFAULT_DELIVERY, speedMph: mph, seamDeg, spinRpm: 0 });
  const t = useClock(flight.end.t);
  const now = positionAt(flight, t);
  const force = flight.samples[0].forces.swing[1];
  const a = force / ball.mass;
  const T = flight.end.t;
  const guess = 50 * a * T * T;
  const path = flight.samples.map((s) => [s.p[0], s.p[1] * 100] as [number, number]);
  const steady = flight.samples.map((s) => [s.p[0], 50 * a * s.t * s.t] as [number, number]);
  return (
    <Scene n={n} title="A small push becomes a big bend" text={<>
      <p>The push is less than the weight of an apple, but it <b>never lets up</b>. Each moment it adds a bit more sideways speed, so the ball drifts faster and faster.</p>
      <p>That is why swing looks late: in twice the time the ball moves about four times as far sideways.</p>
      <Tex block>{String.raw`\text{sideways}\approx\tfrac12\,\frac{F}{m}\,t^2=\tfrac12\times\frac{${force.toFixed(2)}}{${ball.mass}}\times${T.toFixed(2)}^2=${(guess / 100).toFixed(2)}\,\text m`}</Tex>
    </>}>
      <Dial label="Bowling speed" value={mph} min={50} max={90} step={1} onChange={setMph} format={(v) => `${v} mph`} />
      <Dial label="Seam angle" value={seamDeg} min={-30} max={30} step={1} onChange={setSeam} format={(v) => `${v}°`} />
      <Plot series={[{ points: path, color: '#e8b04b', label: 'full model' }, { points: steady, color: '#b9b7c4', dashed: true, label: '½at² guess' }]} xLabel="distance down the pitch (m)" yLabel="sideways (cm), + off" includeZero minSpan={60} marker={[{ x: now.p[0], y: now.p[1] * 100, color: '#c42b36' }]} />
      <p className="note">t = {t.toFixed(2)} s · moved {Math.abs(now.p[1] * 100).toFixed(0)} cm so far. The first half of the pitch gives only {Math.abs(100 * (flight.samples.find((s) => s.p[0] >= 8.85)?.p[1] ?? 0)).toFixed(0)} cm of the {Math.abs(flight.end.p[1] * 100).toFixed(0)} cm.</p>
    </Scene>
  );
}

export function SpinWhyScene({ n }: { n: number }) {
  const [rpm, setRpm] = useState(1800);
  const v = 52 * MPH;
  const lift = (r: number) => forceScale(ball, v) * liftCoefficient(ball, spinParameter(ball, rpmToRad(r), v));
  const f = lift(rpm);
  return (
    <Scene n={n} title="Why spinning makes a push" text={<>
      <p>Seen from the side, with backspin. The top of the ball moves <b>with</b> the passing air and helps it along, so the air clings further round. The bottom moves <b>against</b> it, so the air lets go early.</p>
      <p>The wake is thrown downwards, and the ball is pushed up. Turn the spin the other way (topspin) and the ball is pushed down.</p>
    </>}>
      <Dial label="Spin rate" value={rpm} min={0} max={3000} step={50} onChange={setRpm} format={(x) => `${x} rpm`} />
      {/* side view: the ball travels to the right */}
      <Wake bend={(f / forceScale(ball, v)) * 90} label={['top of ball', 'bottom of ball']} force={f} spin={rpm} side />
      <p className="note">Push: {f.toFixed(2)} N, compared with a weight of {(ball.mass * 9.81).toFixed(2)} N. At 52 mph.</p>
      <Plot series={[{ points: range(0, 3000).map((r) => [r, lift(r)] as [number, number]), color: '#c42b36' }]} xLabel="spin rate (rpm)" yLabel="Magnus push (N)" includeZero marker={[{ x: rpm, y: f, color: '#e8b04b' }]} onX={(x) => setRpm(Math.round(x / 50) * 50)} />
    </Scene>
  );
}
