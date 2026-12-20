import { useMemo, useState } from 'react';
import { Plot } from '../components/Plot';
import { Dial, References, Tag, Tex, hue, LiveEq, tint } from '../components/ui';
import { DEFAULT_BALL, DEG } from '../physics/constants';
import { fullDelivery, turnOffPitch } from '../physics/delivery';
import { REFERENCE_WEATHER } from '../physics/atmosphere';
import { DEFAULT_PITCH } from '../physics/pitch';
import { DEFAULT_DELIVERY, Delivery, simulate } from '../physics/trajectory';
import { seamAt } from '../physics/wobble';
import { ChapterHeader, NextChapter, Scene, useClock } from '../story';

const CALM = { ...REFERENCE_WEATHER, sunStirring: 0 };
const range = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

/** The ball seen from above and from in front, at one moment of its rock. */
function RockingBall({ seamDeg, tiltDeg }: { seamDeg: number; tiltDeg: number }) {
  const ball = (cx: number, turn: number, title: string) => (
    <g>
      <circle cx={cx} cy={105} r={80} fill="var(--red)" />
      <line x1={cx} y1={25} x2={cx} y2={185} stroke="var(--cream)" strokeWidth={12} strokeDasharray="6 2" transform={`rotate(${turn} ${cx} 105)`} />
      <line x1={cx} y1={8} x2={cx} y2={202} stroke="var(--cream)" strokeDasharray="3 5" opacity={0.5} />
      <text x={cx} y={224} textAnchor="middle">{title}</text>
    </g>
  );
  return (
    <svg className="flow" viewBox="0 0 520 235" role="img" aria-label={`Seam angle ${seamDeg.toFixed(0)} degrees, lean ${tiltDeg.toFixed(0)} degrees`}>
      {ball(130, seamDeg, `from above: angle ${seamDeg.toFixed(0)}°`)}
      {ball(390, tiltDeg, `from in front: lean ${tiltDeg.toFixed(0)}°`)}
    </svg>
  );
}

function RockingClock({ delivery, duration }: { delivery: Delivery; duration: number }) {
  const clock = useClock(duration, 0.12);
  const now = seamAt(delivery, clock);
  return <RockingBall seamDeg={now.seamDeg} tiltDeg={now.tiltDeg} />;
}

export default function Wobble() {
  const [wobbleDeg, setWobble] = useState(20);
  const [seamDeg, setSeam] = useState(5);
  const [spinRpm, setSpin] = useState(700);
  const [wobblePhaseDeg, setPhase] = useState(0);

  // worked out only when a slider moves
  const { rocking, flight, flat, landed, turned } = useMemo(() => {
    const steady: Delivery = { ...DEFAULT_DELIVERY, seamDeg, spinRpm };
    const rocking: Delivery = { ...steady, wobbleDeg, wobblePhaseDeg };
    const full = fullDelivery(DEFAULT_BALL, rocking, CALM, DEFAULT_PITCH);
    return {
      rocking,
      flight: simulate(DEFAULT_BALL, rocking),
      flat: simulate(DEFAULT_BALL, steady),
      landed: seamAt(rocking, full.before.end.t),
      turned: full.bounce?.deviationDeg ?? 0,
    };
  }, [seamDeg, spinRpm, wobbleDeg, wobblePhaseDeg]);
  // the whole turn-against-timing curve; moving the timing slider only moves the dot on it
  const curve = useMemo(() => range(0, 360, 49).map((p): [number, number] => {
    const d: Delivery = { ...DEFAULT_DELIVERY, seamDeg, spinRpm, wobbleDeg, wobblePhaseDeg: p };
    return [p, turnOffPitch(DEFAULT_BALL, d, CALM, DEFAULT_PITCH)];
  }), [seamDeg, spinRpm, wobbleDeg]);
  const plan = (f: typeof flight) => f.samples.map((s) => [s.p[0], s.p[1] * 100] as [number, number]);

  const size = <Dial label="Wobble size" value={wobbleDeg} min={0} max={40} step={1} onChange={setWobble} format={(v) => (v === 0 ? 'none, a steady seam' : `${v}° each way`)} />;
  const angle = <Dial label="Average seam angle" value={seamDeg} min={-30} max={30} step={1} onChange={setSeam} format={(v) => `${v}°`} />;

  return (
    <>
      <div className="wrap">
        <ChapterHeader path="/wobble" />

        <Scene n={1} title="A seam that rocks" text={<>
          <p>Bowled cleanly, the ball spins around a line square to the seam, and the seam stands still. Let the fingers come off slightly differently and those two lines no longer match. Now the seam <b>rocks</b>, once every turn of the ball.</p>
          <p>It is not random in flight: the same release always rocks the same way. Bowlers who do this on purpose call it the <b>wobble seam</b>.</p>
        </>}>
          <RockingClock delivery={rocking} duration={flight.end.t} />
          {size}
          {angle}
          <LiveEq
            from="The seam was let go slightly off its spin axis, so it circles that axis once a turn. Seen from above, anything going round a circle traces a sine wave."
            law={`\\theta(t) = ${tint(hue.a, '\\theta_0')} + ${tint(hue.b, 'W')}\\sin(2\\pi\\,${tint(hue.c, 'n')}\\,t + ${tint(hue.d, '\\varphi')})`}
            now={`\\theta(t) = ${tint(hue.a, seamDeg + '^\\circ')} + ${tint(hue.b, wobbleDeg + '^\\circ')}\\sin(2\\pi\\,(${tint(hue.c, (spinRpm / 60).toFixed(1))})\\,t + ${tint(hue.d, wobblePhaseDeg + '^\\circ')})`}
            terms={[['\\theta_0', 'average seam angle', hue.a], ['W', 'wobble size: how far it rocks each side', hue.b], ['n', 'turns of the ball each second', hue.c], ['\\varphi', 'where in the rock it was at release', hue.d], ['t', 'time since release (s)']]}
          />
          <Dial label="Spin rate" value={spinRpm} min={200} max={1500} step={50} onChange={setSpin} format={(v) => `${v} rpm, ${(v / 60).toFixed(0)} rocks a second`} />
          <Plot series={[{ points: range(0, flight.end.t, 160).map((t) => [t, seamAt(rocking, t).seamDeg]), color: '#e8b04b' }]} xLabel="time since release (s)" yLabel="seam angle (°)" includeZero minSpan={30} />
        </Scene>

        <Scene n={2} title="It swings less" text={<>
          <p>Swing needs one side to stay the seam side. When the seam rocks past straight, the sides <b>swap over</b>, and the push one way is partly undone by the push the other way.</p>
          <p>Set the average angle near zero for the biggest effect. With a large average angle the seam never crosses straight, so wobble matters less.</p>
          <p>Drop tests through a wind tunnel found the same: more wobble, less swing force. <Tag kind="measured" /></p>
        </>}>
          <Plot series={[{ points: plan(flat), color: '#b9b7c4', dashed: true, label: 'steady seam' }, { points: plan(flight), color: '#e8b04b', label: 'wobbling' }]} xLabel="distance (m), seen from above" yLabel="swing in the air (cm), + off" includeZero minSpan={40} />
          {size}
          {angle}
          <p className="note">Swing: steady {(flat.swingDeviation * 100).toFixed(0)} cm, wobbling {(flight.swingDeviation * 100).toFixed(0)} cm.</p>
        </Scene>

        <Scene n={3} title="Which way will it go?" text={<>
          <p>When it lands, what counts is how the seam is sitting <b>at that instant</b>. Pointing to off, the ball turns to off. Pointing to leg, it goes the other way. Leaning over, the leather lands first and little happens.</p>
          <p>Change the timing of the rock by a fraction of a turn. To the batter, and often to the bowler, the two releases look alike.</p>
          <p>That the wobble seam is hard to read off the pitch is what players report. How big the effect is here comes from our bounce model. <Tag kind="hypothesis" /></p>
        </>}>
          <RockingBall seamDeg={landed.seamDeg} tiltDeg={landed.tiltDeg} />
          <p className="note">At the moment it lands. It turns <b>{Math.abs(turned).toFixed(2)}° {turned > 0.005 ? 'to off' : turned < -0.005 ? 'to leg' : ''}</b>, about {Math.abs(Math.tan(turned * DEG) * 500).toFixed(0)} cm over 5 m.</p>
          <Dial label="Timing of the rock" value={wobblePhaseDeg} min={0} max={360} step={5} onChange={setPhase} format={(v) => `${v}° into a rock at release`} />
          {size}
          <Plot series={[{ points: curve, color: '#7fc79a' }]} xLabel="timing of the rock at release (°)" yLabel="turn off the pitch (°), + off" includeZero minSpan={1} marker={[{ x: wobblePhaseDeg, y: turned, color: '#ff6b6b' }]} onX={(x) => setPhase(Math.round(x / 5) * 5)} />
        </Scene>

        <details>
          <summary>The sums, and what is left out</summary>
          <Tex block>{String.raw`\theta(t)=\theta_0+A\sin(2\pi n t+\varphi),\qquad \text{lean}(t)=A\cos(2\pi n t+\varphi)`}</Tex>
          <p>θ₀ is the average seam angle, A the wobble size, n the spin in turns a second and φ the timing at release. A ball has nearly the same inertia about every axis, so the seam’s axis circles the spin axis once per turn.</p>
          <p>The swing and bounce models are the ones from earlier chapters, fed the seam as it is at each moment. Left out: the wobble growing or dying in flight, and any effect of the rocking itself on the air. <Tag kind="assumption" /></p>
        </details>
      </div>
      <NextChapter path="/wobble" />
      <References ids={['grimshaw', 'barton', 'mehta1985', 'shah']} />
    </>
  );
}
