import { useState } from 'react';
import { Plot } from '../components/Plot';
import { SideView } from '../components/SideView';
import { Dial, hue, LiveEq, References, Tex, tint } from '../components/ui';
import { DEFAULT_BALL, DEG, G, MPH } from '../physics/constants';
import { DEFAULT_DELIVERY, Delivery, positionAt, simulate } from '../physics/trajectory';
import { ChapterHeader, NextChapter, Scene, useClock } from '../story';

const VACUUM = { ...DEFAULT_BALL, airDensity: 0 };

export default function Flight() {
  const [mph, setMph] = useState(75);
  const [angle, setAngle] = useState(-3.5);
  const d: Delivery = { ...DEFAULT_DELIVERY, speedMph: mph, elevationDeg: angle, spinRpm: 0 };
  const f = simulate(VACUUM, d);
  const t = useClock(f.end.t);
  const now = positionAt(f, t);
  const vx = mph * MPH * Math.cos(angle * DEG);
  const vz = mph * MPH * Math.sin(angle * DEG);
  const aim = { mph, angle, set: (m: number, a: number) => { setMph(m); setAngle(a); } };
  const arcs = [{ flight: f, color: '#e8b04b', label: 'no air' }];
  const speed = <Dial label="Bowling speed" value={mph} min={40} max={100} step={1} onChange={setMph} format={(v) => `${v} mph`} />;
  const release = <Dial label="Release angle" value={angle} min={-8} max={3} step={0.1} onChange={setAngle} format={(v) => `${v.toFixed(1)}°`} />;

  return (
    <>
      <div className="wrap">
        <ChapterHeader path="/flight" />

        <Scene n={1} title="A ball, let go" text={<p>One force acts: weight. It pulls straight down the whole way, and the ball arrives in about half a second.</p>}>
          <SideView arcs={arcs} time={t} aim={aim} />
          {speed}
          {release}
          <p className="note">{f.pitched ? `Pitches ${f.end.p[0].toFixed(1)} m from release` : `Reaches the batter ${f.end.p[2].toFixed(2)} m high`} after {f.end.t.toFixed(3)} s.</p>
        </Scene>

        <Scene n={2} title="Two motions at once" text={<><p>Watch the two shadows. The one on the ground moves at a steady pace. The one on the wall speeds up as it falls. The arc is just both happening together.</p></>}>
          <SideView arcs={arcs} time={t} shadows />
          <p className="note">t = {t.toFixed(2)} s · x = {now.p[0].toFixed(1)} m (v_x = {vx.toFixed(1)} m/s) · z = {now.p[2].toFixed(2)} m (falling at {Math.max(0, G * t - vz).toFixed(1)} m/s)</p>
          <LiveEq
            from={<>Newton’s second law with only weight acting: <Tex>{'ma=-mg'}</Tex>. The mass cancels, so every ball speeds up downwards at the same rate. Add that up twice and you have the height.</>}
            law={`z = ${tint(hue.a, 'z_0')} + ${tint(hue.b, 'v_z')}\\,${tint(hue.c, 't')} - \\tfrac12 g\\,${tint(hue.c, 't')}^2`}
            now={`\\begin{aligned} z &= ${tint(hue.a, f.samples[0].p[2].toFixed(2))} + (${tint(hue.b, vz.toFixed(1))})(${tint(hue.c, f.end.t.toFixed(3))}) - \\tfrac12(9.81)(${tint(hue.c, f.end.t.toFixed(3))})^2 \\\\ &= ${f.end.p[2].toFixed(2)}\\ \\text{m} \\end{aligned}`}
            terms={[['z_0', 'height of the hand at release (m)', hue.a], ['v_z', 'vertical speed out of the hand, from the release angle (m/s, minus is downwards)', hue.b], ['t', f.pitched ? 'time until it pitches (s)' : 'time until it reaches the batter (s)', hue.c], ['g', 'gravity, 9.81 m/s²']]}
          />
        </Scene>

        <Scene n={3} title="The release angle sets the length" text={<p>A degree of release angle moves the pitching point by metres. Short, good length and yorker are mostly this one number.</p>}>
          <SideView arcs={arcs} time={t} aim={aim} />
          {speed}
          {release}
          <Plot series={[{ points: Array.from({ length: 56 }, (_, i) => -8 + i * 0.1).map((a) => [a, simulate(VACUUM, { ...d, elevationDeg: a })] as const).filter(([, x]) => x.pitched).map(([a, x]) => [a, x.end.p[0]] as [number, number]), color: '#e8b04b' }]} xLabel="release angle (°)" yLabel="pitches at (m)" marker={f.pitched ? [{ x: angle, y: f.end.p[0], color: '#ff6b6b' }] : []} onX={(x) => setAngle(Math.round(x * 10) / 10)} />
          <p className="note">{f.pitched ? `Pitches at ${f.end.p[0].toFixed(1)} m` : 'A full toss: it never touches the ground'}</p>
        </Scene>
      </div>
      <NextChapter path="/flight" />
      <References ids={['mcc', 'mehta1985']} />
    </>
  );
}
