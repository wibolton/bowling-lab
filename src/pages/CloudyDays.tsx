import { useState } from 'react';
import { FlowDiagram } from '../components/FlowDiagram';
import { Plot } from '../components/Plot';
import { Dial, References, Tag, Tex } from '../components/ui';
import { OVERCAST, SUNNY, WeatherDials } from '../components/WeatherPanel';
import { airDensity, airViscosity, ballInWeather, flyInWeather, turbulenceIntensity, Weather } from '../physics/atmosphere';
import { reynolds } from '../physics/aero';
import { DEFAULT_BALL, MPH } from '../physics/constants';
import { swingState } from '../physics/swing';
import { DEFAULT_DELIVERY, Delivery, Flight } from '../physics/trajectory';

const A = '#e8b04b';
const B = '#7db4ff';
import { WeatherIntro } from '../components/Intros';
import { Bench, ChapterHeader, NextChapter, TestIt } from '../story';

export default function CloudyDays() {
  const [day, setDay] = useState<'A' | 'B'>('A');
  const [sun, setSun] = useState<Weather>(SUNNY);
  const [cloud, setCloud] = useState<Weather>(OVERCAST);
  const [stirring, setStirring] = useState(0);
  const [mph, setMph] = useState(75);
  const [seamDeg, setSeam] = useState(20);
  const d: Delivery = { ...DEFAULT_DELIVERY, speedMph: mph, seamDeg };
  const a: Weather = { ...sun, sunStirring: stirring };
  const b: Weather = { ...cloud, sunStirring: stirring };

  const fa = flyInWeather(DEFAULT_BALL, d, a);
  const fb = flyInWeather(DEFAULT_BALL, d, b);
  const line = (f: Flight, y: (s: Flight['end']) => number) => f.samples.map((s) => [s.p[0], y(s)] as [number, number]);
  const pair = (y: (s: Flight['end']) => number) => [
    { points: line(fa, y), color: A, label: 'A: sunny' },
    { points: line(fb, y), color: B, label: 'B: overcast' },
  ];
  const stateOf = (w: Weather) => {
    const ball = ballInWeather(DEFAULT_BALL, w);
    return swingState(ball, reynolds(ball, mph * MPH), d);
  };

  // Swap one weather difference at a time, from the sunny day towards the overcast one
  const move = (w: Weather) => 100 * flyInWeather(DEFAULT_BALL, d, w).lateral;
  const base = move(a);
  const suspects = [
    { name: 'Humidity', value: move({ ...a, humidity: b.humidity }) - base },
    { name: 'Temperature', value: move({ ...a, tempC: b.tempC }) - base },
    { name: 'Air pressure', value: move({ ...a, pressure: b.pressure }) - base },
    { name: 'Cloud (via turbulence)', value: move({ ...a, cloud: b.cloud }) - base },
    { name: 'Wind', value: move({ ...a, windSpeed: b.windSpeed, windDeg: b.windDeg }) - base },
  ];
  const scale = Math.max(20, ...suspects.map((s) => Math.abs(s.value)));
  const reN = (w: Weather) => (airDensity(w) * mph * MPH * DEFAULT_BALL.diameter) / airViscosity(w.tempC);

  return (
    <>
      <div className="wrap">
        <ChapterHeader path="/cloudy" />
        <WeatherIntro />
        <TestIt>Same delivery, sunny and overcast</TestIt>

        <Bench controls={<>
          <Dial label="The hypothesis: turbulence added by full sunshine" value={stirring} min={0} max={3} step={0.1} onChange={setStirring} format={(v) => (v === 0 ? 'none' : `+${v.toFixed(1)}%`)} hint="Starts at none, because it has not been measured. Turn it up to see what the idea would mean." />
          <Dial label="Bowling speed (both)" value={mph} min={60} max={95} step={1} onChange={setMph} format={(v) => `${v} mph`} />
          <Dial label="Seam angle (both)" value={seamDeg} min={-30} max={30} step={1} onChange={setSeam} format={(v) => `${v}°`} />
          <div className="terms">
            <button className="key" aria-pressed={day === 'A'} onClick={() => setDay('A')}>Sunny sky</button>
            <button className="key" aria-pressed={day === 'B'} onClick={() => setDay('B')}>Overcast sky</button>
          </div>
          <WeatherDials key={day} w={day === 'A' ? sun : cloud} set={(p) => (day === 'A' ? setSun({ ...sun, ...p }) : setCloud({ ...cloud, ...p }))} />
        </>}>
          <div className="readouts">
            <div><label>Swing, sunny</label><strong style={{ color: A }}>{(fa.swingDeviation * 100).toFixed(0)} cm</strong></div>
            <div><label>Swing, overcast</label><strong style={{ color: B }}>{(fb.swingDeviation * 100).toFixed(0)} cm</strong></div>
          </div>
          <Plot series={pair((s) => s.p[1] * 100)} xLabel="distance (m)" yLabel="sideways (cm), + off" includeZero minSpan={40} />
          <div className="grid2">
            <FlowDiagram aero={stateOf(a)} seamDeg={seamDeg} title={`Sunny: ${turbulenceIntensity(a).toFixed(1)}% turbulence`} />
            <FlowDiagram aero={stateOf(b)} seamDeg={seamDeg} title={`Overcast: ${turbulenceIntensity(b).toFixed(1)}% turbulence`} />
          </div>
          <h3 style={{ marginTop: 20 }}>Which difference did the work?</h3>
          <p className="note">Each sunny condition swapped, one at a time, for the overcast one. Right of centre means more movement to off.</p>
          <div className="suspects">
            {suspects.map((s) => (
              <div key={s.name} style={{ display: 'contents' }}>
                <span>{s.name}</span>
                <div className="bar">
                  <i style={{ background: s.value < 0 ? 'var(--red-hi)' : 'var(--green)', left: s.value < 0 ? `${50 - (50 * -s.value) / scale}%` : '50%', width: `${(50 * Math.abs(s.value)) / scale}%` }} />
                </div>
                <output>{(Math.abs(s.value) < 0.05 ? 0 : s.value).toFixed(1)} cm</output>
              </div>
            ))}
          </div>
        </Bench>

        <section className="block">
          <div className="eyebrow">The proposed chain</div>
          <h2>From sunshine to swing, link by link</h2>
          <ol>
            <li>Sun heats the pitch more than the air above it. <Tag kind="measured" /></li>
            <li>Warm ground stirs that air. <Tag kind="hypothesis" /> Cambridge measurements on four English days found this convection was mostly too weak.</li>
            <li>Turbulent oncoming air makes the smooth side’s boundary layer turn turbulent early. <Tag kind="measured" /> in wind tunnels with grids.</li>
            <li>Both sides then separate at similar angles, the wake straightens and conventional swing is lost. <Tag kind="measured" /> in tunnels.</li>
            <li>How much turbulence sunshine adds, and the exact curve used here. <Tag kind="assumption" /></li>
          </ol>
          <p>A difference seen between cloudy and sunny matches would be a correlation. It would not by itself show that cloud caused it: pitch dampness, wind, the age of the ball and who was bowling all change too.</p>
        </section>
      </div>

      <section className="paper">
        <div className="wrap">
          <div className="eyebrow">Humidity, on its own</div>
          <h2>Muggy air is not heavy air</h2>
          <p>Humidity, cloud and turbulence are three different things. Humidity is water vapour in the air; cloud is what blocks the sun; turbulence is how churned the air is. A day can have any mix.</p>
          <div className="grid2">
            <figure>
              <Plot series={[0, 1].map((h) => ({ points: Array.from({ length: 41 }, (_, t) => [t + 5, airDensity({ ...b, humidity: h, tempC: t + 5 })] as [number, number]), color: h ? '#2d63b8' : '#b9791a', label: h ? '100% humid' : 'dry' }))}
                xLabel="temperature (°C)" yLabel="air density (kg/m³)" />
              <figcaption>Water vapour is lighter than the air it replaces. The gap between the lines is all humidity can do to density.</figcaption>
            </figure>
            <figure>
              <Plot series={[{ points: Array.from({ length: 41 }, (_, t) => [t + 5, airViscosity(t + 5) * 1e5] as [number, number]), color: '#c42b36' }]} xLabel="temperature (°C)" yLabel="viscosity (×10⁻⁵ Pa s)" />
              <figcaption>Temperature raises viscosity and lowers density, so Reynolds number falls on hot days.</figcaption>
            </figure>
          </div>
          <Tex block>{String.raw`\rho=\frac{p-p_v}{R_dT}+\frac{p_v}{R_vT},\qquad Re=\frac{\rho vD}{\mu}`}</Tex>
          <p>Right now: Re is {(reN(a) / 1e5).toFixed(3)} × 10⁵ on the sunny day and {(reN(b) / 1e5).toFixed(3)} × 10⁵ on the overcast one.</p>
          <p>
            Humidity changes Reynolds number by under 1% and controlled tests have found no extra swing <Tag kind="measured" />. Measurements found the seam does not swell <Tag kind="measured" />.
            A 1976 proposal of a tiny condensation shock near 100% humidity would, if anything, reduce conventional swing <Tag kind="hypothesis" />.
          </p>
          <details>
            <summary>Model details and limits</summary>
            <Tex block>{String.raw`\begin{gathered}I = 0.4\% + 0.08\%\,U_{\text{wind}} + H\,(1-\text{cloud})\\ Re_s^{\text{eff}}=Re_s\big(1-0.48\,\text{smoothstep}(0.5\%,2.5\%,I)\big)\end{gathered}`}</Tex>
            <p>H is the hypothesis slider. The end point of the second expression follows grid tests in which a new ball stops swinging conventionally above Re of about 1.1 to 1.2 × 10⁵; everything else here is assumed. Eddy size, which probably matters, is ignored, as are gusts that vary during a flight. Wind is subtracted from the ball’s velocity before the forces are worked out, and is taken as uniform across the pitch.</p>
          </details>
        </div>
      </section>
      <NextChapter path="/cloudy" />
      <References ids={['grimshaw', 'james2012', 'scobie2020', 'jackson', 'bentley', 'sherwin', 'binnie']} />
    </>
  );
}
