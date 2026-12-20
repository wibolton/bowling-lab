import { useState } from 'react';
import { PitchDials } from '../components/PitchDials';
import { Plot } from '../components/Plot';
import { Dial, References, Tag, Tex } from '../components/ui';
import { rpmToRad } from '../physics/aero';
import { DEFAULT_BALL, DEG, MPH } from '../physics/constants';
import { DEFAULT_PITCH, impact, ImpactResult, Pitch, pitchSurface } from '../physics/pitch';
import { spinAxis, Vec3 } from '../physics/trajectory';

/** Side view and plan view of the velocity before and after the bounce. */
function Bounce({ v, r }: { v: Vec3; r: ImpactResult }) {
  const k = 5.5;
  const turn = r.deviationDeg * 8; // exaggerated for the plan view
  return (
    <svg className="flow" viewBox="0 0 420 330" role="img" aria-label="Velocity before and after the bounce">
      <text x={0} y={14}>side view</text>
      <line x1={0} x2={420} y1={130} y2={130} stroke="#b89a6a" strokeWidth={8} />
      <line x1={210 - v[0] * k} y1={126 + v[2] * k} x2={210} y2={126} stroke="currentColor" strokeWidth={3} />
      <line x1={210} y1={126} x2={210 + r.v[0] * k} y2={126 - r.v[2] * k} stroke="#e8b04b" strokeWidth={4} />
      <circle cx={210 + r.v[0] * k} cy={126 - r.v[2] * k} r={5} fill="#e8b04b" />
      <circle cx={210} cy={114} r={13} fill="var(--red)" />
      <text x={20} y={152}>in {(Math.atan2(-v[2], v[0]) / DEG).toFixed(1)}° down</text>
      <text x={400} y={152} textAnchor="end">out {(Math.atan2(r.v[2], r.v[0]) / DEG).toFixed(1)}° up</text>
      <text x={0} y={188}>plan view (turn drawn 8× larger)</text>
      <line x1={20} y1={255} x2={210} y2={255} stroke="currentColor" strokeWidth={3} />
      <line x1={210} y1={255} x2={400} y2={255} stroke="currentColor" strokeDasharray="5 5" opacity={0.4} />
      <line x1={210} y1={255} x2={210 + 190 * Math.cos(turn * DEG)} y2={255 - 190 * Math.sin(turn * DEG)} stroke="#7fc79a" strokeWidth={4} />
      <circle cx={210 + 190 * Math.cos(turn * DEG)} cy={255 - 190 * Math.sin(turn * DEG)} r={5} fill="#7fc79a" />
      <text x={400} y={188} textAnchor="end">OFF ↑</text>
      <text x={400} y={326} textAnchor="end">LEG ↓</text>
    </svg>
  );
}
import { PitchIntro } from '../components/Intros';
import { Bench, ChapterHeader, NextChapter, TestIt } from '../story';

export default function SeamMovement() {
  const [pitch, setPitch] = useState<Pitch>(DEFAULT_PITCH);
  const [mph, setMph] = useState(72);
  const [down, setDown] = useState(12);
  const [seamDeg, setSeam] = useState(20);
  const [tiltDeg, setTilt] = useState(0);
  const [rpm, setRpm] = useState(700);
  const [side, setSide] = useState(0);

  const speed = mph * MPH;
  const v: Vec3 = [speed * Math.cos(down * DEG), 0, -speed * Math.sin(down * DEG)];
  const back = spinAxis(seamDeg, tiltDeg).map((c) => c * rpmToRad(rpm)) as Vec3;
  const omega: Vec3 = [back[0] + rpmToRad(side), back[1], back[2]];
  const input = { v, omega, seamDeg, tiltDeg };
  const r = impact(DEFAULT_BALL, pitch, input);
  const surf = r.surface;
  const sweep = (from: number, to: number, fn: (x: number) => number) =>
    Array.from({ length: 41 }, (_, i) => from + ((to - from) * i) / 40).map((x) => [x, fn(x)] as [number, number]);

  return (
    <>
      <div className="wrap">
        <ChapterHeader path="/seam" />
        <PitchIntro />
        <TestIt>Every part of the collision</TestIt>

        <Bench controls={<>
          <h4>The ball arriving</h4>
          <Dial label="Speed at impact" value={mph} min={40} max={90} step={1} onChange={setMph} format={(x) => `${x} mph`} />
          <Dial label="Descent angle" value={down} min={5} max={25} step={0.5} onChange={setDown} format={(x) => `${x}°`} />
          <Dial label="Seam angle" value={seamDeg} min={-45} max={45} step={1} onChange={setSeam} format={(x) => `${x}°`} />
          <Dial label="Seam lean from upright" value={tiltDeg} min={-45} max={45} step={1} onChange={setTilt} format={(x) => `${x}°`} hint="Lean it and the ball lands on leather" />
          <Dial label="Backspin" value={rpm} min={0} max={2500} step={50} onChange={setRpm} format={(x) => `${x} rpm`} />
          <Dial label="Sidespin (finger or wrist spin)" value={side} min={-2500} max={2500} step={50} onChange={setSide} format={(x) => `${x} rpm`} />
          <h4>The pitch</h4>
          <PitchDials p={pitch} set={(x) => setPitch({ ...pitch, ...x })} />
        </>}>
          <Bounce v={v} r={r} />
            <div className="readouts">
              <div><label>Seam movement</label><strong>{r.deviationDeg.toFixed(2)}°</strong><em>{Math.abs(Math.tan(r.deviationDeg * DEG) * 500).toFixed(0)} cm over 5 m</em></div>
              <div><label>Speed kept</label><strong>{(r.speedKept * 100).toFixed(0)}%</strong></div>
              <div><label>Contact</label><strong>{r.gripped ? 'grips' : 'skids'}</strong></div>
              <div><label>On the seam</label><strong>{(r.seamEngagement * 100).toFixed(0)}%</strong></div>
              <div><label>Restitution e</label><strong>{surf.restitution.toFixed(2)}</strong></div>
              <div><label>Friction μ</label><strong>{surf.friction.toFixed(2)}</strong></div>
            </div>

            <Plot series={[{ points: sweep(0.08, 0.22, (m) => impact(DEFAULT_BALL, { ...pitch, moisture: m }, input).deviationDeg), color: '#7fc79a' }]} xLabel="water content" yLabel="movement (°), + off" includeZero marker={[{ x: pitch.moisture, y: r.deviationDeg, color: '#ff6b6b' }]} />
            <Plot series={[{ points: sweep(-45, 45, (t) => impact(DEFAULT_BALL, pitch, { ...input, tiltDeg: t }).deviationDeg), color: '#e8b04b' }]} xLabel="seam lean (°)" yLabel="movement (°), + off" includeZero marker={[{ x: tiltDeg, y: r.deviationDeg, color: '#ff6b6b' }]} />
            <Plot series={[{ points: sweep(0.08, 0.22, (m) => pitchSurface({ ...pitch, moisture: m }).restitution), color: '#7db4ff', label: 'restitution' }, { points: sweep(0.08, 0.22, (m) => pitchSurface({ ...pitch, moisture: m }).friction), color: '#ff6b6b', label: 'friction' }]} xLabel="water content" yLabel="coefficient" includeZero />
              <p>A wetter pitch grips more and returns less bounce <Tag kind="measured" /> in laboratory drop and sledge tests. Grass lowers friction and quickens the pitch <Tag kind="measured" />.</p>
              <p>A lean of a few degrees is enough to miss the seam, which could be one reason two similar deliveries behave differently <Tag kind="hypothesis" />.</p>
              <p>How hard the raised seam turns the ball, and how damp or grass changes that, has no measurement we could find <Tag kind="assumption" />.</p>
        </Bench>
      </div>

      <section className="paper">
        <div className="wrap">
          <div className="eyebrow">The collision</div>
          <h2>Impulse in, new velocity and spin out</h2>
          <Tex block>{String.raw`J_n=(1+e)\,m\,|v_n| = ${r.normalImpulse.toFixed(2)}\ \text{N s}`}</Tex>
          <Tex block>{String.raw`\mathbf J_f=-\min\!\Big(\mu J_n,\ \tfrac{k}{1+k}m|\mathbf u|\Big)\hat{\mathbf u},\qquad \mathbf u=\mathbf v_t+\boldsymbol\omega\times\mathbf r`}</Tex>
          <Tex block>{String.raw`\begin{gathered}\mathbf v'=\mathbf v+\frac{J_n\hat{\mathbf n}+\mathbf J_f+J_s\hat{\mathbf s}}{m},\\ \boldsymbol\omega'=\boldsymbol\omega+\frac{\mathbf r\times\mathbf J_f}{kmR^2},\\ J_s=${r.seamImpulse.toFixed(3)}\ \text{N s}\end{gathered}`}</Tex>
          <p>u is the velocity of the contact point over the ground. If friction can stop that sliding during contact the ball grips and rolls away; otherwise it skids.</p>
          <details>
            <summary>Where the numbers come from</summary>
            <p><b>Restitution.</b> Howard’s laboratory pitches rose linearly as they dried to about 0.4 at 12% water, then fell to about 0.3 as they cracked. The slope on the wet side is ours.</p>
            <p><b>Friction.</b> Rises with water content, more on loosely compacted pitches, and with a broken surface (Howard); grass reduces it (McAuliffe and Gibbs, as reported by Howard). The fitted numbers are ours.</p>
            <p><b>Surface tilt.</b> A real pitch dents, so the ball pushes off a slight ramp: 2° on a hard pitch to 8° or more on a soft one. This is our stand-in; rigid-body models are known to get pace better than bounce angle.</p>
            <Tex block>{String.raw`J_s=0.22\;B\;e^{-(\text{lean}/12^\circ)^2}\sin(\theta_{\text{seam}}-\theta_{\text{path}})\,J_n`}</Tex>
            <p><b>Seam term.</b> B is how well the seam bites, larger on soft, damp pitches and adjusted by the grass hypothesis. The whole expression is our assumption, set to give movement of a degree or two.</p>
            <p><b>Limits.</b> One instant of contact, a rigid ball with a solid sphere’s inertia (k = 0.4), a flat uniform pitch, and no randomness. Real seam movement depends on exactly which stitch lands, and on cracks.</p>
          </details>
          <h3 style={{ marginTop: 28 }}>And cloudy days?</h3>
          <p>Cloud slows evaporation, so a morning or overcast pitch may stay damp and soft for longer, which in this model lets the seam bite more. That link is plausible but unproven <Tag kind="hypothesis" />.</p>
        </div>
      </section>
      <NextChapter path="/seam" />
      <References ids={['howard', 'james2005', 'carre1999', 'carre2004', 'mcauliffe', 'mcc']} />
    </>
  );
}
