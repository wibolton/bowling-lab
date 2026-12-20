import { useState } from 'react';
import { FlowDiagram } from '../components/FlowDiagram';
import { Plot } from '../components/Plot';
import { Dial, References, hue, LiveEq, tint } from '../components/ui';
import { Ball, DEFAULT_BALL, MPH } from '../physics/constants';
import { area, dragForce, reynolds } from '../physics/aero';
import { swingState } from '../physics/swing';
import { DEFAULT_DELIVERY, simulate } from '../physics/trajectory';
import { ReScale, SurfaceZoom } from '../components/SurfaceZoom';
import { DragPicture } from '../components/DragPicture';

const range = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
import { AirIntro } from '../components/Intros';
import { ChapterHeader, NextChapter, Scene } from '../story';

export default function Aerodynamics() {
  const ball: Ball = DEFAULT_BALL;
  const [mph, setMph] = useState(80);
  const [wear, setWear] = useState(0.1);

  const v = mph * MPH;
  const re = reynolds(ball, v);
  const state = swingState(ball, re, { seamDeg: 0, wear, shine: 0, tiltDeg: 0 });
  const fd = dragForce(ball, v, state.cd);

  const curve = (fn: (mph: number) => number) => range(30, 110, 81).map((m) => [m, fn(m)] as [number, number]);
  const cdAt = (m: number) => swingState(ball, reynolds(ball, m * MPH), { seamDeg: 0, wear, shine: 0, tiltDeg: 0 }).cd;
  const weight = ball.mass * 9.81;
  const arrival = simulate(ball, { ...DEFAULT_DELIVERY, speedMph: mph, seamDeg: 0, wear, spinRpm: 0 }).end.speed / MPH;
  const speed = <Dial label="Bowling speed" value={mph} min={30} max={110} step={1} onChange={setMph} format={(x) => `${x} mph`} />;

  return (
    <>
      <div className="wrap">
        <ChapterHeader path="/aerodynamics" />
        <AirIntro />
        <Scene n={2} title="How hard does the air push back?" text={<>
          <p>A ball has to shove air out of its way, and the air shoves back. That push is called <b>drag</b>. It points straight against the ball’s motion and slows it down.</p>
          <p>Drag the blue arrow to bowl faster. At {mph} mph the air pushes with {(fd / weight).toFixed(1)} times the ball’s own weight, and the ball reaches the batter at about <b>{arrival.toFixed(0)} mph</b>.</p>
          <p>Speed counts <b>twice</b> in the push, so twice as fast means roughly four times as hard. On the graph, the blue line drops below the dashed one at high speed: the next step shows why.</p>
        </>}>
          <DragPicture mph={mph} drag={fd} weight={weight} onSpeed={setMph} />
          {speed}
          <Plot series={[{ points: curve((m) => dragForce(ball, m * MPH, ball.cdLaminar)), color: '#b9b7c4', dashed: true, label: 'speed alone' }, { points: curve((m) => dragForce(ball, m * MPH, cdAt(m))), color: '#7db4ff', label: 'this ball' }]}
            xLabel="bowling speed (mph)" yLabel="push against the ball (N)" includeZero marker={[{ x: mph, y: fd, color: '#ff6b6b' }]} onX={(x) => setMph(Math.round(x))} />
          <LiveEq
            from="Each second the ball runs into a tube of air as wide as itself and v metres long, and shoves it up to speed v. More air, each bit pushed harder: that is why speed appears twice."
            law={`F_D = \\tfrac12\\,\\rho\\,${tint(hue.a, 'C_D')}\\,A\\,${tint(hue.b, 'v')}^2`}
            now={`F_D = \\tfrac12(${ball.airDensity})(${tint(hue.a, state.cd.toFixed(2))})(${area(ball).toFixed(5)})(${tint(hue.b, v.toFixed(1))})^2 = ${fd.toFixed(2)}\\,\\text{N}`}
            terms={[['\\rho', 'how heavy the air is (kg/m³)'], ['C_D', 'how much this shape and surface resist the flow', hue.a], ['A', 'the area the air sees head on (m²)'], ['v', 'bowling speed (m/s)', hue.b]]}
          />
        </Scene>

        <Scene n={3} title="Two kinds of air next to the leather" text={<>
          <p>A very thin skin of air rides on the ball. It is either <b>orderly</b>, sliding in neat layers like pouring honey, or <b>churning</b>, like a tap turned on hard.</p>
          <p>The air’s <b>momentum</b> tries to stir it up and its <b>stickiness</b> tries to keep it in line. The <b>Reynolds number</b> is the score in that fight: the higher it is, the closer the skin is to churning.</p>
        </>}>
          <SurfaceZoom turbulence={state.off.turbulence} mph={mph} />
          {speed}
          <Dial label="How worn the ball is" value={wear} min={0} max={1} step={0.05} onChange={setWear} format={(x) => (x < 0.15 ? 'new' : x > 0.6 ? 'old and rough' : 'used')} />
          <ReScale re={re} />
          <LiveEq
            from="A contest between two things the air does. Its momentum breaks the layer up; its stickiness smooths it out. Their ratio has no units, so it works for a cricket ball or an airliner."
            law={`Re = \\frac{\\text{momentum}}{\\text{stickiness}} = \\frac{\\rho\\,${tint(hue.b, 'v')}\\,D}{\\mu}`}
            now={`Re = \\frac{(${ball.airDensity})(${tint(hue.b, (mph * MPH).toFixed(1))})(${ball.diameter.toFixed(3)})}{${(ball.airViscosity * 1e5).toFixed(2)}\\times10^{-5}} = ${Math.round(re / 1000)}{,}000`}
            terms={[['\\rho', 'air density (kg/m³)'], ['v', 'bowling speed (m/s)', hue.b], ['D', 'width of the ball (m)'], ['\\mu', 'viscosity: how sticky the air is. A rough ball starts churning at a lower score.']]}
          />
        </Scene>

        <Scene n={4} title="Why a bowler should care" text={<p>Churning air has more energy, so it <b>holds on further round the ball</b> before letting go. The gap behind gets narrower and the drag eases. Do this to one side only and the ball swings: that is the next chapter.</p>}>
          <FlowDiagram aero={state} seamDeg={0} />
          {speed}
          <Dial label="How worn the ball is" value={wear} min={0} max={1} step={0.05} onChange={setWear} format={(x) => (x < 0.15 ? 'new' : x > 0.6 ? 'old and rough' : 'used')} />
          <p className="note">The gold dots mark where the air lets go: {state.off.separationDeg.toFixed(0)}° round from the front.</p>
        </Scene>
      </div>

      <NextChapter path="/aerodynamics" />
      <References ids={['mehta1985', 'achenbach', 'sayers', 'barton', 'mcc']} />
    </>
  );
}
