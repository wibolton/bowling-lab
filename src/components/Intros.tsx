// The first, gentle scenes of each chapter: one idea and one control at a time.
import { useState } from 'react';
import { airDensity, ballInWeather, REFERENCE_WEATHER, saturationPressure } from '../physics/atmosphere';
import { area, forceScale, reynolds } from '../physics/aero';
import { DEFAULT_BALL as ball, DEG, MPH } from '../physics/constants';
import { DEFAULT_PITCH, impact } from '../physics/pitch';
import { swingState } from '../physics/swing';
import { DEFAULT_DELIVERY, simulate, Vec3 } from '../physics/trajectory';
import { Scene, useClock } from '../story';
import { FlowDiagram } from './FlowDiagram';
import { clamp, Handle } from './Handle';
import { Plot } from './Plot';
import { ReverseWhy } from './ReverseWhy';
import { SideView } from './SideView';
import { BendScene, WakeScene } from './Why';
import { Dial, hue, LiveEq, Tex, tint } from './ui';

const span = (a: number, b: number) => Array.from({ length: 31 }, (_, i) => a + ((b - a) * i) / 30);

export function AirIntro() {
  const [mph, setMph] = useState(75);
  const d = { ...DEFAULT_DELIVERY, speedMph: mph, spinRpm: 0, seamDeg: 0, wear: 0 };
  const air = simulate(ball, d);
  const vacuum = simulate({ ...ball, airDensity: 0 }, d);
  const t = useClock(Math.max(air.end.t, vacuum.end.t));
  return (
    <Scene n={1} title="Switch the air on" text={<p>The same release, with and without air. With air the ball is slower when it arrives: it has lost {(mph - air.end.speed / MPH).toFixed(1)} mph on the way.</p>}>
      <SideView time={t} arcs={[{ flight: vacuum, color: '#b9b7c4', label: 'no air', dashed: true }, { flight: air, color: '#7db4ff', label: 'with air' }]} />
      <Dial label="Bowling speed" value={mph} min={40} max={100} step={1} onChange={setMph} format={(v) => `${v} mph`} />
      <Plot series={[{ points: span(40, 100).map((m) => [m, m] as [number, number]), color: '#b9b7c4', dashed: true, label: 'no air' }, { points: span(40, 100).map((m) => [m, simulate(ball, { ...d, speedMph: m }).end.speed / MPH] as [number, number]), color: '#7db4ff', label: 'with air' }]} xLabel="speed out of the hand (mph)" yLabel="speed at the batter (mph)" marker={[{ x: mph, y: air.end.speed / MPH, color: '#ff6b6b' }]} onX={(x) => setMph(Math.round(x))} />
    </Scene>
  );
}

const state = (mph: number, seamDeg: number) => swingState(ball, reynolds(ball, mph * MPH), { seamDeg, wear: 0.05, shine: 0, tiltDeg: 0 });

export function SwingIntro() {
  const [seam, setSeam] = useState(0);
  const [mph, setMph] = useState(75);
  return (
    <>
      <Scene n={1} title="Tilt the seam" text={<p>With the seam straight, both sides are alike. Now grab the end of the seam and turn it. The seam roughs up the air on <b>one side only</b>, that side holds on longer, and the ball is pushed towards it.</p>}>
        <FlowDiagram aero={state(75, seam)} seamDeg={seam} onSeam={setSeam} />
        <Dial label="Seam angle" value={seam} min={-30} max={30} step={1} onChange={setSeam} format={(v) => `${v}°`} />
        <LiveEq
          from="The same recipe as drag, turned sideways. The new number, the side force coefficient, comes from how much further round one side holds the air than the other."
          law={`\\begin{aligned} ${tint(hue.a, 'C_S')} &= C_{max}\\,\\frac{${tint(hue.b, '\\phi_{off}-\\phi_{leg}')}}{\\phi_{rough}-\\phi_{smooth}} \\\\ F_S &= \\tfrac12\\,\\rho\\,A\\,${tint(hue.a, 'C_S')}\\,v^2 \\end{aligned}`}
          now={`\\begin{aligned} ${tint(hue.a, 'C_S')} &= ${tint(hue.a, state(75, seam).cs.toFixed(3))}\\quad(${tint(hue.b, '\\phi_{off}-\\phi_{leg} = ' + state(75, seam).deltaDeg.toFixed(1) + '^\\circ')}) \\\\ F_S &= \\tfrac12(${ball.airDensity})(${area(ball).toFixed(5)})(${tint(hue.a, state(75, seam).cs.toFixed(3))})(${(75 * MPH).toFixed(1)})^2 = ${(forceScale(ball, 75 * MPH) * state(75, seam).cs).toFixed(3)}\\,\\text{N} \\end{aligned}`}
          terms={[['C_S', 'side force coefficient at 75 mph, + towards off', hue.a], ['\\phi', 'angle from the front at which the air lets go on each side', hue.b], ['C_{max}', 'the most our model allows: 0.2, our assumption from tunnel and tracking results'], ['F_S', 'the sideways push (N)']]}
        />
      </Scene>
      <WakeScene n={2} />
      <BendScene n={3} />
      <Scene n={4} title="Bowl it faster, and it reverses" text={<>
        <p>Same seam, more pace. The push shrinks, passes through zero and points the <b>other way</b>. With this nearly new ball that happens at about 95 mph; a rougher ball reverses sooner. In tests, new balls switch at roughly 85 to 100 mph and well-used ones below about 70 mph, so our model is late for a worn ball.</p>
        <p>The rule has not changed: <b>the side where the air hangs on longer wins</b>. But at very high speed the smooth side churns by itself, with a thin, fresh layer that hangs on a long way. The seam side was tripped early, so its layer has grown thick and sluggish, and now gives up first.</p>
      </>}>
        <ReverseWhy />
        <Dial label="Bowling speed" value={mph} min={40} max={110} step={1} onChange={setMph} format={(v) => `${v} mph`} />
        <Plot series={[{ points: span(40, 110).map((m) => [m, state(m, 20).cs] as [number, number]), color: '#7fc79a' }]} xLabel="bowling speed (mph)" yLabel="side force coefficient, + off" includeZero marker={[{ x: mph, y: state(mph, 20).cs, color: '#ff6b6b' }]} onX={(x) => setMph(Math.round(x))} />
      </Scene>
    </>
  );
}

export function WeatherIntro() {
  const [humidity, setHumidity] = useState(0.4);
  const [turbulence, setTurbulence] = useState(0.4);
  const rho = airDensity({ ...REFERENCE_WEATHER, humidity });
  const vapour = humidity * saturationPressure(REFERENCE_WEATHER.tempC);
  // sunStirring with a clear sky is the simplest way to dial in an intensity
  const rough = ballInWeather(ball, { ...REFERENCE_WEATHER, cloud: 0, sunStirring: turbulence - 0.4 });
  const stirred = (i: number) => {
    const b = ballInWeather(ball, { ...REFERENCE_WEATHER, cloud: 0, sunStirring: i - 0.4 });
    return swingState(b, reynolds(b, 75 * MPH), DEFAULT_DELIVERY).cs;
  };
  return (
    <>
      <Scene n={1} title="Is humid air heavier?" text={<p>It feels heavy. It is not: water vapour weighs less than the air it pushes out. Slide from dry to saturated and the density barely moves.</p>}>
        <svg className="flow" viewBox="0 0 400 70" role="img" aria-label="Air density">
          <text x={0} y={14}>air density {rho.toFixed(3)} kg/m³</text>
          <rect x={0} y={24} width={rho * 320} height={16} fill="var(--sky)" />
          <text x={0} y={62}>dry air at the same temperature: {airDensity({ ...REFERENCE_WEATHER, humidity: 0 }).toFixed(3)}</text>
        </svg>
        <Dial label="Relative humidity" value={humidity} min={0} max={1} step={0.01} onChange={setHumidity} format={(v) => `${Math.round(v * 100)}%`} />
        <LiveEq
          from="Air is dry air plus water vapour, each a gas obeying p = ρRT. Vapour takes the place of some dry air, and its molecules are lighter."
          law={`\\rho = \\frac{p-${tint(hue.a, 'p_v')}}{R_d\\,T} + \\frac{${tint(hue.a, 'p_v')}}{R_v\\,T}`}
          now={`\\rho = \\frac{101325-${tint(hue.a, vapour.toFixed(0))}}{287\\times293} + \\frac{${tint(hue.a, vapour.toFixed(0))}}{461.5\\times293} = ${rho.toFixed(3)}\\,\\text{kg/m}^3`}
          terms={[['p', 'total air pressure (Pa)'], ['p_v', 'the part of it due to water vapour, set by your humidity at 20 °C (Pa)', hue.a], ['R_d, R_v', 'gas constants of dry air and vapour'], ['T', 'temperature (kelvin)']]}
        />
        <Plot series={[{ points: span(0, 1).map((h) => [h * 100, airDensity({ ...REFERENCE_WEATHER, humidity: h })] as [number, number]), color: '#7db4ff' }]} xLabel="relative humidity (%)" yLabel="air density (kg/m³)" includeZero marker={[{ x: humidity * 100, y: rho, color: '#ff6b6b' }]} onX={(x) => setHumidity(x / 100)} />
      </Scene>
      <Scene n={2} title="What if the air is already churning?" text={<p>Swing needs one side calm and one side rough. Stir the oncoming air and the calm side turns rough too. The difference, and the swing, fade away.</p>}>
        <FlowDiagram aero={swingState(rough, reynolds(rough, 75 * MPH), DEFAULT_DELIVERY)} seamDeg={DEFAULT_DELIVERY.seamDeg} />
        <Dial label="Turbulence in the air" value={turbulence} min={0.4} max={3.4} step={0.1} onChange={setTurbulence} format={(v) => `${v.toFixed(1)}%`} />
        <Plot series={[{ points: span(0.4, 3.4).map((i) => [i, stirred(i)] as [number, number]), color: '#7fc79a' }]} xLabel="turbulence in the air (%)" yLabel="side force coefficient" includeZero marker={[{ x: turbulence, y: stirred(turbulence), color: '#ff6b6b' }]} onX={setTurbulence} />
      </Scene>
    </>
  );
}

const ARRIVING: Vec3 = [30 * Math.cos(12 * DEG), 0, -30 * Math.sin(12 * DEG)];

export function PitchIntro() {
  const [moisture, setMoisture] = useState(0.13);
  const [seam, setSeam] = useState(20);
  const bounce = impact(ball, { ...DEFAULT_PITCH, moisture }, { v: ARRIVING, omega: [0, 0, 0], seamDeg: 0, tiltDeg: 0 });
  const turn = impact(ball, DEFAULT_PITCH, { v: ARRIVING, omega: [0, 0, 0], seamDeg: seam, tiltDeg: 0 }).deviationDeg;
  return (
    <>
      <Scene n={1} title="The bounce takes something away" text={<p>The ground gives back only part of the downward speed, and friction takes some of the forward speed. A damp pitch takes more.</p>}>
        <svg className="flow" viewBox="0 0 400 130" role="img" aria-label="Speed before and after bouncing">
          <text x={0} y={14}>before: {(Math.hypot(...ARRIVING) / MPH).toFixed(0)} mph</text>
          <rect x={0} y={22} width={360} height={18} fill="var(--cream)" />
          <text x={0} y={68}>after: {(Math.hypot(...bounce.v) / MPH).toFixed(0)} mph</text>
          <rect x={0} y={76} width={360 * bounce.speedKept} height={18} fill="var(--brass)" />
          <text x={0} y={120}>restitution {bounce.surface.restitution.toFixed(2)} · friction {bounce.surface.friction.toFixed(2)}</text>
        </svg>
        <Dial label="Pitch moisture" value={moisture} min={0.1} max={0.2} step={0.005} onChange={setMoisture} format={(v) => `${(v * 100).toFixed(1)}% water`} />
        <LiveEq
          from="A bounce is one short, hard push. Straight out of the ground it returns only a fraction of the speed you came in with. Along the ground, friction can take at most a fixed share of that push."
          law={`J_n = (1+${tint(hue.a, 'e')})\\,m\\,|v_n|,\\qquad J_f \\le ${tint(hue.b, '\\mu')}\\,J_n`}
          now={`\\begin{aligned} J_n &= (1+${tint(hue.a, bounce.surface.restitution.toFixed(2))})(${ball.mass})(${(bounce.normalImpulse / ((1 + bounce.surface.restitution) * ball.mass)).toFixed(1)}) = ${bounce.normalImpulse.toFixed(2)}\\,\\text{N s} \\\\ J_f &\\le (${tint(hue.b, bounce.surface.friction.toFixed(2))})(${bounce.normalImpulse.toFixed(2)}) = ${(bounce.surface.friction * bounce.normalImpulse).toFixed(2)}\\,\\text{N s} \\end{aligned}`}
          terms={[['J_n', 'push out of the ground (newton seconds)'], ['e', 'restitution: share of the into-the-ground speed given back', hue.a], ['m', 'mass of the ball (kg)'], ['v_n', 'speed into the surface (m/s)'], ['J_f', 'backwards drag of friction'], ['\\mu', 'how grippy the pitch is', hue.b]]}
        />
        <Plot series={[{ points: span(0.1, 0.2).map((m) => [m * 100, 100 * impact(ball, { ...DEFAULT_PITCH, moisture: m }, { v: ARRIVING, omega: [0, 0, 0], seamDeg: 0, tiltDeg: 0 }).speedKept] as [number, number]), color: '#e8b04b' }]} xLabel="pitch moisture (% water)" yLabel="speed kept (%)" marker={[{ x: moisture * 100, y: 100 * bounce.speedKept, color: '#ff6b6b' }]} onX={(x) => setMoisture(x / 100)} />
      </Scene>
      <Scene n={2} title="Land it on the seam" text={<><p>The raised seam bites and turns the ball towards where it points. A degree or two is plenty.</p><Tex block>{String.raw`\text{turn}=${turn.toFixed(2)}^\circ\approx ${Math.abs(Math.tan(turn * DEG) * 500).toFixed(0)}\,\text{cm over 5 m}`}</Tex></>}>
        <svg className="flow" viewBox="0 0 400 200" role="img" aria-label="The ball turning off the pitch, seen from above">
          <line x1={0} y1={100} x2={200} y2={100} stroke="currentColor" strokeWidth={3} />
          <line x1={200} y1={100} x2={400} y2={100} stroke="currentColor" strokeDasharray="5 5" opacity={0.35} />
          <line className="stream" x1={200} y1={100} x2={200 + 190 * Math.cos(turn * 8 * DEG)} y2={100 - 190 * Math.sin(turn * 8 * DEG)} stroke="#7fc79a" strokeWidth={5} />
          <circle cx={200} cy={100} r={26} fill="var(--red)" />
          <line x1={200 - 26 * Math.cos(seam * DEG)} y1={100 + 26 * Math.sin(seam * DEG)} x2={200 + 26 * Math.cos(seam * DEG)} y2={100 - 26 * Math.sin(seam * DEG)} stroke="#f3ead8" strokeWidth={5} strokeDasharray="6 2" />
          <Handle
            x={200 + 52 * Math.cos(seam * DEG)}
            y={100 - 52 * Math.sin(seam * DEG)}
            label={`Seam angle ${seam} degrees`}
            onDrag={(x, y) => setSeam(Math.round(clamp(Math.atan2(100 - y, Math.max(x - 200, 1)) / DEG, -45, 45)))}
            onNudge={(_, dy) => setSeam(clamp(seam + dy, -45, 45))}
          />
          <text x={396} y={14} textAnchor="end">OFF ↑ · turn drawn 8× larger</text>
        </svg>
        <Plot series={[{ points: Array.from({ length: 91 }, (_, i) => [i - 45, impact(ball, DEFAULT_PITCH, { v: ARRIVING, omega: [0, 0, 0], seamDeg: i - 45, tiltDeg: 0 }).deviationDeg] as [number, number]), color: '#7fc79a' }]} xLabel="seam angle (°)" yLabel="turn (°), + off" includeZero marker={[{ x: seam, y: turn, color: '#ff6b6b' }]} />
        <Dial label="Seam angle" value={seam} min={-45} max={45} step={1} onChange={setSeam} format={(v) => `${v}°`} />
      </Scene>
    </>
  );
}
