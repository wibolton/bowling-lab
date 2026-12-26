import { usePlayer } from '../motion';
import { useEffect, useMemo, useState } from 'react';
import { BallView, CameraName, FORCE_COLOURS, PitchView } from '../components/Scenes';
import { FlowDiagram } from '../components/FlowDiagram';
import { Plot } from '../components/Plot';
import { Dial, References, Tex } from '../components/ui';
import { BALL_PARAMS, Ball, BallParamInfo, DEFAULT_BALL, MPH } from '../physics/constants';
import { forceScale } from '../physics/aero';
import { DEFAULT_DELIVERY, Delivery, Flight, positionAt, simulate } from '../physics/trajectory';

const A_COLOUR = '#e8b04b';
const B_COLOUR = '#7fc79a';

type Pair = { name: string; a: Partial<Delivery>; b: Partial<Delivery> };
const COMPARISONS: Pair[] = [
  { name: 'Outswing v inswing', a: { seamDeg: 20 }, b: { seamDeg: -20 } },
  { name: '70 mph v 90 mph', a: { speedMph: 70 }, b: { speedMph: 90 } },
  { name: 'Seam 5\u00b0 v 20\u00b0', a: { seamDeg: 5 }, b: { seamDeg: 20 } },
  { name: 'New v old ball', a: { speedMph: 90, wear: 0 }, b: { speedMph: 90, wear: 0.9, shine: 1 } },
];
const SINGLES: { name: string; d: Partial<Delivery> }[] = [
  { name: 'Outswinger', d: { seamDeg: 20 } },
  { name: 'Inswinger', d: { seamDeg: -20 } },
  { name: 'Reverse swing', d: { speedMph: 92, wear: 0.9, shine: -1, seamDeg: 8 } },
  { name: 'Contrast swing', d: { speedMph: 68, wear: 0.9, shine: 1, seamDeg: 0 } },
];

const signed = (v: number, digits = 0) => `${v > 0 ? '+' : ''}${v.toFixed(digits)}`;
const sideName = (y: number) => (Math.abs(y) < 0.005 ? 'straight' : y > 0 ? 'to off' : 'to leg');

function Controls({ d, set }: { d: Delivery; set: (p: Partial<Delivery>) => void }) {
  return (
    <>
      <Dial label="Bowling speed" value={d.speedMph} min={50} max={100} step={1} onChange={(speedMph) => set({ speedMph })} format={(v) => `${v} mph`} />
      <Dial label="Seam angle" value={d.seamDeg} min={-45} max={45} step={1} onChange={(seamDeg) => set({ seamDeg })} format={(v) => `${signed(v)}\u00b0`} hint="+ points to off, − points to leg" />
      <Dial label="Ball wear" value={d.wear} min={0} max={1} step={0.05} onChange={(wear) => set({ wear })} format={(v) => (v < 0.15 ? `new ${v.toFixed(2)}` : v > 0.6 ? `old ${v.toFixed(2)}` : v.toFixed(2))} />
      <Dial label="Shine asymmetry" value={d.shine} min={-1} max={1} step={0.05} onChange={(shine) => set({ shine })} format={(v) => (v === 0 ? 'even' : `${v > 0 ? 'off' : 'leg'} side ${Math.round(Math.abs(v) * 100)}%`)} hint="Which side the fielders have polished" />
      <Dial label="Spin axis tilt" value={d.tiltDeg} min={-60} max={60} step={1} onChange={(tiltDeg) => set({ tiltDeg })} format={(v) => `${signed(v)}\u00b0`} hint="Tilting the seam makes backspin push sideways (Magnus)" />
      <Dial label="Spin rate" value={d.spinRpm} min={0} max={2500} step={50} onChange={(spinRpm) => set({ spinRpm })} format={(v) => `${v} rpm`} />
      <Dial label="Initial line" value={d.lineDeg} min={-4} max={4} step={0.1} onChange={(lineDeg) => set({ lineDeg })} format={(v) => `${signed(v, 1)}\u00b0`} />
      <Dial label="Release angle" value={d.elevationDeg} min={-8} max={4} step={0.1} onChange={(elevationDeg) => set({ elevationDeg })} format={(v) => `${signed(v, 1)}\u00b0`} />
      <Dial label="Release height" value={d.releaseHeight} min={1.6} max={2.6} step={0.05} onChange={(releaseHeight) => set({ releaseHeight })} format={(v) => `${v.toFixed(2)} m`} />
    </>
  );
}

/** Keeps what is being typed, so a half-written number such as "0." is not thrown away. */
function NumberBox({ info, value, onChange }: { info: BallParamInfo; value: number; onChange: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className="num" type="number" aria-label={info.label} min={info.min} max={info.max} step={info.step}
      value={draft ?? value}
      onChange={(e) => {
        const text = e.target.value;
        setDraft(text);
        const v = Number(text);
        // zero only where the range starts there: a ball with no mass or size cannot be flown
        if (text !== '' && (v > 0 || (v === 0 && info.min === 0))) onChange(v);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

function path(f: Flight, y: (s: Flight['end']) => number) {
  return f.samples.map((s) => [s.p[0], y(s)] as [number, number]);
}
import { SwingIntro } from '../components/Intros';
import { ChapterHeader, NextChapter, TestIt } from '../story';

export default function SwingLab() {
  const [ball, setBall] = useState<Ball>(DEFAULT_BALL);
  const [a, setA] = useState<Delivery>(DEFAULT_DELIVERY);
  const [b, setB] = useState<Delivery>({ ...DEFAULT_DELIVERY, seamDeg: -20 });
  const [compare, setCompare] = useState(false);
  const [editing, setEditing] = useState<'A' | 'B'>('A');
  const [view, setView] = useState<'ball' | CameraName>('ball');
  const [wide, setWide] = useState(true);
  const [playing, setPlaying] = usePlayer(true);
  const [rate, setRate] = useState(0.25);
  const [time, setTime] = useState(0);

  const fa = useMemo(() => simulate(ball, a), [ball, a]);
  const fb = useMemo(() => simulate(ball, b), [ball, b]);
  const duration = compare ? Math.max(fa.end.t, fb.end.t) : fa.end.t;

  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      // hold for a moment at the end, then bowl again
      setTime((t) => (t > duration + 0.2 ? 0 : t + dt * rate));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, rate, duration]);

  const editingB = compare && editing === 'B';
  const d = editingB ? b : a;
  const flight = editingB ? fb : fa;
  const setD = (p: Partial<Delivery>) => (editingB ? setB : setA)((old) => ({ ...old, ...p }));
  const now = positionAt(flight, Math.min(time, flight.end.t));

  const deliveries = compare ? [{ f: fa, d: a, c: A_COLOUR, n: 'A' }, { f: fb, d: b, c: B_COLOUR, n: 'B' }] : [{ f: fa, d: a, c: A_COLOUR, n: 'A' }];
  const series = (y: (s: Flight['end']) => number) => deliveries.map((x) => ({ points: path(x.f, y), color: x.c, label: compare ? `delivery ${x.n}` : undefined }));

  const speedSweep = useMemo(() => {
    const speeds = Array.from({ length: 26 }, (_, i) => 50 + i * 2);
    const run = (base: Delivery) => speeds.map((speedMph) => [speedMph, 100 * simulate(ball, { ...base, speedMph }, { dt: 0.008 }).swingDeviation] as [number, number]);
    return { a: run(a), b: compare ? run(b) : null };
  }, [ball, a, b, compare]);

  const qa = forceScale(ball, now.speed);
  const rows = (f: Flight) => ({
    swing: `${Math.abs(f.swingDeviation * 100).toFixed(0)} cm ${sideName(f.swingDeviation)}`,
    magnus: `${Math.abs(f.magnusDeviation * 100).toFixed(0)} cm ${sideName(f.magnusDeviation)}`,
    time: `${f.end.t.toFixed(3)} s`,
    speed: `${(f.end.speed / MPH).toFixed(1)} mph`,
    re: f.samples[0].re.toExponential(2),
    end: f.pitched ? `pitches at ${f.end.p[0].toFixed(1)} m` : `${f.end.p[2].toFixed(2)} m high`,
  });
  const ra = rows(fa);
  const rb = rows(fb);
  const readout = (label: string, k: keyof typeof ra) => (
    <div>
      <label>{label}</label>
      <strong>{ra[k]}</strong>
      {compare && <em>{rb[k]}</em>}
    </div>
  );

  return (
    <>
      <div className="wrap">
        <ChapterHeader path="/swing" />
        <SwingIntro />
        <TestIt>Bowl it yourself</TestIt>
        <div className="terms">
            <button className="key" aria-pressed={!compare} onClick={() => { setCompare(false); setEditing('A'); }}>One delivery</button>
            <button className="key" aria-pressed={compare} onClick={() => setCompare(true)}>Compare two</button>
            {(compare ? COMPARISONS : SINGLES).map((p) => (
              <button
                key={p.name}
                className="key"
                onClick={() => {
                  if ('a' in p) { setA({ ...DEFAULT_DELIVERY, ...p.a }); setB({ ...DEFAULT_DELIVERY, ...p.b }); }
                  else setA({ ...DEFAULT_DELIVERY, ...p.d });
                  setTime(0);
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
        <div style={{ height: 16 }} />

        <div className="stage">
          <div className="pair">
          <div className="viewport">
            <div className="hud">
              {(['ball', 'bowler', 'above', 'side'] as const).map((v) => (
                <button key={v} className="key" aria-pressed={view === v} onClick={() => setView(v)}>
                  {v === 'ball' ? 'The ball' : v === 'bowler' ? 'Bowler\u2019s view' : v === 'above' ? 'From above' : 'Side on'}
                </button>
              ))}
              {view !== 'ball' && (
                <button className="key" aria-pressed={wide} onClick={() => setWide(!wide)}>Sideways &times;4</button>
              )}
            </div>
            {view === 'ball' ? (
              <BallView delivery={d} sample={now} spinning={playing} spinSpeed={(d.spinRpm / 60) * 2 * Math.PI * 0.03} />
            ) : (
              <PitchView tracked={deliveries.map((x) => ({ flight: x.f, delivery: x.d, color: x.c }))} time={Math.min(time, duration)} camera={view} exaggerate={wide ? 4 : 1} />
            )}
            <div className="legend">
              {view === 'ball' ? (
                (['drag', 'swing', 'magnus', 'gravity'] as const).map((k) => (
                  <span key={k}>
                    <b style={{ background: FORCE_COLOURS[k] }} />
                    {k} {Math.hypot(...now.forces[k]).toFixed(2)} N
                  </span>
                ))
              ) : (
                <span>ball drawn oversize{wide ? '; sideways movement shown four times larger' : ''}</span>
              )}
            </div>
          </div>
          <div className="liveflow">
            <FlowDiagram aero={now.aero} seamDeg={d.seamDeg} onSeam={(seamDeg) => setD({ seamDeg })} title={`Airflow round delivery ${editingB ? 'B' : 'A'}, seen from above, live. Gold dots: where the air lets go.`} />
          </div>
          </div>
          <div className="panel">
            {compare && (
              <div className="terms" style={{ marginTop: 0 }}>
                <button className="key" style={{ borderColor: A_COLOUR }} aria-pressed={editing === 'A'} onClick={() => setEditing('A')}>Delivery A</button>
                <button className="key" style={{ borderColor: B_COLOUR }} aria-pressed={editing === 'B'} onClick={() => setEditing('B')}>Delivery B</button>
              </div>
            )}
            <Controls d={d} set={setD} />
          </div>
        </div>
        <div className="transport">
          <button className="key" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="key" onClick={() => { setTime(0); setPlaying(false); }}>Restart</button>
          <button className="key" onClick={() => { setA(DEFAULT_DELIVERY); setB({ ...DEFAULT_DELIVERY, seamDeg: -20 }); setBall(DEFAULT_BALL); setTime(0); }}>Reset all</button>
          <input type="range" aria-label="Time in flight" min={0} max={duration} step={0.001} value={Math.min(time, duration)} onChange={(e) => { setPlaying(false); setTime(Number(e.target.value)); }} />
          <span className="note">{Math.min(time, duration).toFixed(3)} s &middot; {(now.speed / MPH).toFixed(1)} mph</span>
          {[0.1, 0.25, 1].map((r) => (
            <button key={r} className="key" aria-pressed={rate === r} onClick={() => setRate(r)}>{r}&times;</button>
          ))}
        </div>

        <div className="readouts">
          {readout('Swing', 'swing')}
          {readout('Magnus drift', 'magnus')}
          {readout('At the batter', 'end')}
          {readout('Flight time', 'time')}
          {readout('Speed on arrival', 'speed')}
          {readout('Reynolds no.', 're')}
        </div>

        <div className="grid2">
          <figure>
            <Plot series={series((s) => s.p[1] * 100)} xLabel="distance (m)" yLabel="sideways (cm), + off" minSpan={20} includeZero />
            <figcaption>Seen from above.</figcaption>
          </figure>
          <figure>
            <Plot series={series((s) => s.p[2])} xLabel="distance (m)" yLabel="height (m)" includeZero />
            <figcaption>Seen from the side. Bounce is not part of this experiment.</figcaption>
          </figure>
          <figure>
            <Plot series={series((s) => s.speed / MPH)} xLabel="distance (m)" yLabel="speed (mph)" minSpan={4} />
            <figcaption>Drag takes pace off all the way down.</figcaption>
          </figure>
          <figure>
            <Plot series={series((s) => s.forces.swing[1])} xLabel="distance (m)" yLabel="side force (N), + off" minSpan={0.4} includeZero />
            <figcaption>The side force changes as the ball slows.</figcaption>
          </figure>
          <figure>
          <Plot
            height={260}
            series={[{ points: speedSweep.a, color: A_COLOUR, label: compare ? 'delivery A' : undefined }, ...(speedSweep.b ? [{ points: speedSweep.b, color: B_COLOUR, label: 'delivery B' }] : [])]}
            xLabel="release speed (mph)" yLabel="swing (cm), + off" includeZero minSpan={20}
            marker={[{ x: a.speedMph, y: fa.swingDeviation * 100, color: A_COLOUR }, ...(compare ? [{ x: b.speedMph, y: fb.swingDeviation * 100, color: B_COLOUR }] : [])]}
          />
            <figcaption>Swing against pace. Where it crosses zero, swing reverses; wear the ball and watch that point move.</figcaption>
          </figure>
        </div>

      </div>

      <section className="paper">
        <div className="wrap">
          <div className="eyebrow">The equation that draws the path</div>
          <Tex block>{String.raw`\begin{gathered}m\frac{d\mathbf v}{dt}=\underbrace{-\tfrac12\rho A C_D\,|\mathbf v|\,\mathbf v}_{\text{drag}}\\ +\underbrace{\tfrac12\rho A C_S|\mathbf v|^2\,\hat{\mathbf s}}_{\text{swing}}\\ +\underbrace{\tfrac12\rho A C_L|\mathbf v|^2(\hat{\boldsymbol\omega}\times\hat{\mathbf v})}_{\text{Magnus}}\\ +\underbrace{m\mathbf g}_{\text{gravity}}\end{gathered}`}</Tex>
          <p>With the numbers for delivery {editingB ? 'B' : 'A'} at {Math.min(time, duration).toFixed(3)} s:</p>
          <Tex block>{String.raw`\tfrac12\rho A v^2 = \tfrac12(${ball.airDensity})(${(Math.PI * (ball.diameter / 2) ** 2).toFixed(5)})(${now.speed.toFixed(1)})^2 = ${qa.toFixed(2)}\,\text{N}`}</Tex>
          <Tex block>{String.raw`\begin{gathered}F_D=${qa.toFixed(2)}\times${now.aero.cd.toFixed(2)}=${(qa * now.aero.cd).toFixed(2)}\,\text{N}\\ F_S=${qa.toFixed(2)}\times(${now.aero.cs.toFixed(3)})=${(qa * now.aero.cs).toFixed(2)}\,\text{N}\\ mg=${(ball.mass * 9.81).toFixed(2)}\,\text{N}\end{gathered}`}</Tex>
          <div className="eyebrow" style={{ marginTop: 40 }}>Go deeper</div>
          <details>
            <summary>The swing model, line by line</summary>
            <p>Each side <i>i</i> gets a transition Reynolds number, lowered by its roughness r and by the seam trip τ that only the side facing the seam receives:</p>
            <Tex block>{String.raw`Re_{t,i}=Re_s\,(1-0.45\,r_i)(1-0.55\,\tau_i),\qquad \tau(\theta)=\tfrac{|\theta|}{20^\circ}\,e^{1-|\theta|/20^\circ}`}</Tex>
            <p>A smooth step blends laminar (82&deg;) into turbulent separation. A disturbed layer thickens at high Re and separates up to 25&deg; earlier:</p>
            <Tex block>{String.raw`\begin{gathered}\phi_i=82^\circ+\sigma\!\left(\tfrac{Re-Re_{t,i}}{1.2\times10^4}\right)\big(\phi_{T,i}-82^\circ\big)\\ \phi_{T,i}=120^\circ-25^\circ\max(r_i,\tau_i)\,\sigma\!\left(\tfrac{Re-1.8\times10^5}{1.2\times10^4}\right)\end{gathered}`}</Tex>
            <Tex block>{String.raw`C_S=k_S\,\frac{\phi_{\text{off}}-\phi_{\text{leg}}}{38^\circ},\qquad \sigma(x)=\frac{1}{1+e^{-x}}`}</Tex>
            <p>Drag blends the laminar and turbulent coefficients using the average turbulence of the two sides. Polishing removes at most 60% of a side’s roughness.</p>
          </details>
          <details>
            <summary>Numerical method</summary>
            <p>Position and velocity are advanced together with classical fourth-order Runge&ndash;Kutta, step 2 ms (8 ms for the speed curve). The last step is interpolated to the batter or the ground. The same inputs always give the same path; halving the step changes the end point by under a millimetre in the tests.</p>
            <Tex block>{String.raw`\mathbf y_{n+1}=\mathbf y_n+\tfrac{h}{6}(\mathbf k_1+2\mathbf k_2+2\mathbf k_3+\mathbf k_4)`}</Tex>
            <p>Axes: x down the pitch, y to the bowler’s left (off side of a right-hander), z up.</p>
          </details>
          <details>
            <summary>Assumptions and limits</summary>
            <ul>
              <li>This is not fluid dynamics. A 2024 review finds that the seam acts more like a row of vortex generators than a single trip, and that published results do not yet explain all the swing seen in ball-tracking data. Separation angles are a fitted-by-hand rule of thumb, not solutions of the flow.</li>
              <li>Here the seam keeps a fixed orientation and the spin does not decay. A rocking seam has its own chapter.</li>
              <li>Still, smooth air of constant density. Weather, wind and turbulence are explored in Cloudy Days.</li>
              <li>Real balls differ; the speeds at which swing reverses vary with ball make, seam height and wear. Treat the values as indicative.</li>
            </ul>
          </details>
          <details>
            <summary>Ball and coefficients: change them, and where they come from</summary>
            <p>The model constants in the equations above (82&deg;, 120&deg;, 25&deg;, 0.45, 0.55, blend widths, 1.8&times;10⁵) are our own modelling choices and stay fixed. The seam disturbs the air most at 20&deg;, but in this simple model the side force is already at full strength by about 10&deg;, so it shows no clear peak. Wind-tunnel tests find a best angle somewhere around 10&deg; to 20&deg;, and the model does not reproduce that peak. Everything below can be changed.</p>
            <table>
              <tbody>
                {BALL_PARAMS.map((p) => (
                  <tr key={p.key}>
                    <td><Tex>{p.symbol}</Tex></td>
                    <td>{p.label}</td>
                    <td><NumberBox info={p} value={ball[p.key]} onChange={(v) => setBall({ ...ball, [p.key]: v })} /> {p.unit}</td>
                    <td><span className="tag">{p.provenance === 'standard' ? 'standard value' : p.provenance === 'literature' ? 'literature' : 'our assumption'}</span></td>
                    <td>{p.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="key" style={{ marginTop: 12, color: 'var(--ink)', background: 'transparent', borderColor: 'var(--ink)' }} onClick={() => setBall(DEFAULT_BALL)}>Restore defaults</button>
          </details>
        </div>
      </section>
      <NextChapter path="/swing" />
      <References ids={['grimshaw', 'mehta2005', 'mehta1985', 'barton', 'sayers', 'scobie', 'achenbach', 'mcc']} />
    </>
  );
}
