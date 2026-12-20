import { useState } from 'react';
import { clamp, Handle, snap } from '../components/Handle';
import { Plot } from '../components/Plot';
import { SideView } from '../components/SideView';
import { Dial, References, hue, LiveEq, Tag, tint } from '../components/ui';
import { area, forceScale, liftCoefficient, rpmToRad, spinParameter } from '../physics/aero';
import { DEFAULT_BALL as ball, MPH } from '../physics/constants';
import { DEFAULT_DELIVERY, Delivery, simulate, spinAxis, Vec3 } from '../physics/trajectory';
import { SpinWhyScene } from '../components/Why';
import { ChapterHeader, NextChapter, Scene, TestIt, useClock } from '../story';

/** Seen from behind the bowler: which way does Magnus push? */
function SpinCompass({ tilt, force, onTilt }: { tilt: number; force: number; onTilt: (deg: number) => void }) {
  const axis = spinAxis(0, tilt);
  const ax = [-axis[1], axis[2]]; // screen right = leg side, screen up = +z
  const f = [-axis[2], -axis[1]]; // axis x velocity, on the same screen axes
  const len = Math.min(110, force * 260);
  return (
    <svg className="flow" viewBox="0 0 300 300" role="img" aria-label="Spin axis and Magnus force seen from behind">
      <circle cx={150} cy={150} r={60} fill="var(--red)" />
      <line x1={150 - ax[0] * 105} y1={150 + ax[1] * 105} x2={150 + ax[0] * 105} y2={150 - ax[1] * 105} stroke="currentColor" strokeWidth={2} strokeDasharray="6 5" />
      <line x1={150} y1={150} x2={150 + f[0] * len} y2={150 - f[1] * len} stroke="var(--brass)" strokeWidth={7} />
      <circle cx={150 + f[0] * len} cy={150 - f[1] * len} r={8} fill="var(--brass)" />
      <Handle
        x={150 + ax[0] * 105}
        y={150 - ax[1] * 105}
        label={`Spin axis tilt ${tilt} degrees`}
        onDrag={(x, y) => {
          // the handle is the leg-side end of the axis; how far it drops below level is the tilt
          const a = (Math.atan2(y - 150, x - 150) * 180) / Math.PI;
          onTilt(snap(clamp(a, -90, 90), 5));
        }}
        onNudge={(_, dy) => onTilt(clamp(tilt - dy * 5, -90, 90))}
      />
      <text x={6} y={154}>OFF</text>
      <text x={294} y={154} textAnchor="end">LEG</text>
      <text x={150} y={292} textAnchor="middle">dashed: spin axis · gold: force</text>
    </svg>
  );
}

const spun = (d: Delivery, omega: Vec3) => simulate(ball, { ...d, omega });

export default function Spin() {
  const [mph, setMph] = useState(52);
  const [rpm, setRpm] = useState(2000);
  const [tilt, setTilt] = useState(0);

  const v = mph * MPH;
  const w = rpmToRad(rpm);
  const S = spinParameter(ball, w, v);
  const cl = liftCoefficient(ball, S);
  const fm = forceScale(ball, v) * cl;
  const d: Delivery = { ...DEFAULT_DELIVERY, speedMph: mph, seamDeg: 0, wear: 0, elevationDeg: 1 };

  const none = spun(d, [0, 0, 0]);
  const back = spun(d, [0, -w, 0]);
  const top = spun(d, [0, w, 0]);
  const t = useClock(Math.max(none.end.t, back.end.t, top.end.t));
  const tilted = spun(d, spinAxis(0, tilt).map((c) => c * w) as Vec3);
  const line = (f: typeof none, y: 1 | 2) => f.samples.map((s) => [s.p[0], y === 1 ? s.p[1] * 100 : s.p[2]] as [number, number]);
  const speed = <Dial label="Speed" value={mph} min={40} max={90} step={1} onChange={setMph} format={(x) => `${x} mph`} />;
  const spin = <Dial label="Spin rate" value={rpm} min={0} max={3000} step={50} onChange={setRpm} format={(x) => `${x} rpm`} />;

  return (
    <>
      <div className="wrap">
        <ChapterHeader path="/spin" />

        <SpinWhyScene n={1} />

        <Scene n={2} title="Backspin holds it up, topspin drags it down" text={<p>The same ball, speed and release three times. Only the spin differs. Topspin makes the ball <b>dip</b>: it lands sooner than the batter expects.</p>}>
          <SideView time={t} arcs={[{ flight: back, color: '#7fc79a', label: 'backspin' }, { flight: none, color: '#b9b7c4', label: 'no spin', dashed: true }, { flight: top, color: '#e8b04b', label: 'topspin' }]} />
          {spin}
        </Scene>

        <Scene n={3} title="Turn the axis, turn the force" text={<p>The push is at right angles to both the spin axis and the direction of travel. Tip the axis over and lift becomes <b>drift</b>.</p>}>
          <SpinCompass tilt={tilt} force={fm} onTilt={setTilt} />
          <Dial label="Spin axis tilt" value={tilt} min={-90} max={90} step={5} onChange={setTilt} format={(x) => `${x}°`} hint="0° is pure backspin. ±90° turns it fully sideways." />
          <Plot series={[{ points: line(tilted, 1), color: '#e8b04b' }]} xLabel="distance (m)" yLabel="drift (cm), + off" includeZero minSpan={40} />
        </Scene>

        <Scene n={4} title="How much push?" text={<p>What matters is how fast the surface spins compared with how fast the ball moves.</p>}>
          <Plot series={[{ points: Array.from({ length: 60 }, (_, i) => [i / 100, liftCoefficient(ball, i / 100)] as [number, number]), color: '#c42b36' }]} xLabel="spin parameter S" yLabel="C_L" includeZero marker={[{ x: Math.min(S, 0.59), y: cl, color: '#e8b04b' }]} onX={(x) => setRpm(Math.round(Math.min(3000, (x * v) / (ball.diameter / 2) / rpmToRad(1)) / 50) * 50)} />
          {speed}
          {spin}
          <LiveEq
            from="A spinning surface drags the air round with it, so the wake leaves off to one side. Pushing air one way pushes the ball the other. S says how big that dragging is compared with the flight."
            law={`${tint(hue.a, 'S')} = \\frac{r\\,${tint(hue.c, '\\omega')}}{${tint(hue.b, 'v')}},\\qquad F_M = \\tfrac12\\,\\rho\\,A\\,${tint(hue.d, 'C_L')}\\,${tint(hue.b, 'v')}^2`}
            now={`\\begin{aligned} ${tint(hue.a, 'S')} &= \\frac{(${(ball.diameter / 2).toFixed(3)})(${tint(hue.c, w.toFixed(0))})}{${tint(hue.b, v.toFixed(1))}} = ${tint(hue.a, S.toFixed(3))} \\\\ F_M &= \\tfrac12(${ball.airDensity})(${area(ball).toFixed(5)})(${tint(hue.d, cl.toFixed(3))})(${tint(hue.b, v.toFixed(1))})^2 = ${fm.toFixed(2)}\\,\\text{N} \\end{aligned}`}
            terms={[['S', 'spin parameter: surface speed ÷ flight speed', hue.a], ['r', 'radius of the ball (m)'], ['\\omega', 'spin rate (radians per second)', hue.c], ['v', 'ball speed (m/s)', hue.b], ['C_L', 'lift coefficient, read from S on the graph above', hue.d]]}
          />
        </Scene>

        <TestIt>Height along the pitch, all three together</TestIt>
        <Plot series={[{ points: line(back, 2), color: '#7fc79a', label: 'backspin' }, { points: line(none, 2), color: '#b9b7c4', label: 'no spin', dashed: true }, { points: line(top, 2), color: '#e8b04b', label: 'topspin' }]} xLabel="distance (m)" yLabel="height (m)" includeZero />
        <p>Release angle here is {d.elevationDeg}° upwards, with an upright seam on a new ball. What spin does when the ball lands is in the pitch chapter.</p>
        <p className="note">
          Lift follows C_L = C_L,max · tanh(k_L S / C_L,max), with k_L = {ball.liftSlope} and C_L,max = {ball.liftMax}. <Tag kind="assumption" /> Both are generic sports-ball values, not cricket measurements.
          Sidespin about a vertical axis pushes sideways; spin about the direction of travel (a finger or wrist spinner’s turn) does little in the air.
        </p>
      </div>
      <NextChapter path="/spin" />
      <References ids={['mehta1985', 'jackson', 'barton']} />
    </>
  );
}
