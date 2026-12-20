// The story: one delivery, built up one idea at a time.
import { usePaused } from './motion';
import { Children, isValidElement, ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dial, Tex } from './components/ui';

export interface Chapter {
  path: string;
  short: string;
  title: string;
  question: string;
  intro: string;
  eq: string;
  was: string;
  now: string;
  missing: string;
}

const M = String.raw`m\mathbf a=`;

export const CHAPTERS: Chapter[] = [
  {
    path: '/flight', short: 'The flight', title: 'Let go of a ball',
    question: 'What path would it take with no air at all?',
    intro: 'Before seam, swing or weather, start with the simplest delivery there is: a ball, a speed, and gravity.',
    eq: M + String.raw`m\mathbf g`,
    was: 'Nothing yet. This is the starting point.', now: 'Speed, release angle and gravity.', missing: 'The air, the seam, spin and the pitch.',
  },
  {
    path: '/aerodynamics', short: 'The air', title: 'Air pushes back',
    question: 'What changes when there is something to fly through?',
    intro: 'Switch the air on. The ball loses pace, and a thin layer of air starts clinging to its surface. That layer is the key to everything after.',
    eq: M + String.raw`m\mathbf g+\mathbf F_D`,
    was: 'A ball falling under gravity alone.', now: 'Drag, Reynolds number and the boundary layer.', missing: 'Any sideways force. A perfectly even ball flies straight.',
  },
  {
    path: '/swing', short: 'The seam', title: 'Why a cricket ball swings',
    question: 'Why does a tilted seam bend the path?',
    intro: 'Make the two sides of the ball different, and the air leaves them at different places. Now there is a push to one side.',
    eq: M + String.raw`m\mathbf g+\mathbf F_D+\mathbf F_S`,
    was: 'An even ball with drag.', now: 'The seam, an older ball and the side force.', missing: 'Spin, weather and the pitch.',
  },
  {
    path: '/spin', short: 'The spin', title: 'Spin and the Magnus force',
    question: 'What does rotating the ball add?',
    intro: 'A spinning surface drags air round with it. Depending on the axis, the ball climbs, dips or drifts.',
    eq: M + String.raw`m\mathbf g+\mathbf F_D+\mathbf F_S+\mathbf F_M`,
    was: 'Swing from a ball that may as well not rotate.', now: 'Backspin, topspin, sidespin and drift.', missing: 'Weather and the pitch.',
  },
  {
    path: '/cloudy', short: 'The sky', title: 'Why does it swing under cloud?',
    question: 'Can the weather really change all that?',
    intro: 'Bowlers have said so for generations. Nobody has settled why. Put each suspect on trial.',
    eq: M + String.raw`m\mathbf g+\mathbf F_D(\rho)+\mathbf F_S(\rho,\mu,I)+\mathbf F_M(\rho)`,
    was: 'Every force in still, standard air.', now: 'Temperature, humidity, wind and turbulence.', missing: 'What happens when the ball lands.',
  },
  {
    path: '/seam', short: 'The pitch', title: 'Seam movement',
    question: 'Why does it change direction when it lands?',
    intro: 'Swing happens in the air. This is the other thing: a collision with the ground, with its own physics.',
    eq: String.raw`m\,\Delta\mathbf v=\mathbf J_{\text{normal}}+\mathbf J_{\text{friction}}+\mathbf J_{\text{seam}}`,
    was: 'The whole flight, up to the ground.', now: 'Bounce, friction, grip and the seam.', missing: 'A seam that will not sit still.',
  },
  {
    path: '/wobble', short: 'The wobble', title: 'The wobble seam',
    question: 'What if the seam will not sit still?',
    intro: 'So far the seam has held its angle all the way down. Let it rock, and the ball swings less, and nobody is quite sure which way it will go off the pitch.',
    eq: String.raw`\theta(t)=\theta_0+A\sin(2\pi nt+\varphi)`,
    was: 'Flight and bounce with a perfectly steady seam.', now: 'A seam that rocks as the ball turns.', missing: 'Joining it all together.',
  },
  {
    path: '/delivery', short: 'The delivery', title: 'Putting it all together',
    question: 'Same bowler, same ball: why a different result?',
    intro: 'Every piece at once. Build the delivery, follow it to the batter, then bowl one yourself.',
    eq: String.raw`\text{flight}\;\rightarrow\;\text{bounce}\;\rightarrow\;\text{flight}`,
    was: 'Each idea on its own.', now: 'All of them together.', missing: 'A great deal of measurement.',
  },
];

export function ChapterHeader({ path }: { path: string }) {
  const i = CHAPTERS.findIndex((c) => c.path === path);
  const c = CHAPTERS[i];
  return (
    <section className="block chapter-head">
      <div className="progress" aria-label={`Chapter ${i + 1} of ${CHAPTERS.length}`}>
        {CHAPTERS.map((x, j) => (
          <Link key={x.path} to={x.path} className={j <= i ? 'done' : ''} title={x.short} aria-label={x.short} />
        ))}
      </div>
      <div className="eyebrow">Chapter {String(i + 1).padStart(2, '0')}</div>
      <h1>{c.title}</h1>
      <p className="lead">{c.intro}</p>
      <Tex block>{c.eq}</Tex>
      <div className="sofar">
        <div><h4>Where we were</h4><p>{c.was}</p></div>
        <div><h4>New here</h4><p>{c.now}</p></div>
        <div><h4>Still missing</h4><p>{c.missing}</p></div>
      </div>
    </section>
  );
}

/** One idea: the words on the left; on the right the picture, with its sliders directly under it. */
export function Scene({ n, title, text, children }: { n: number; title: string; text: ReactNode; children: ReactNode }) {
  const all = Children.toArray(children);
  const isDial = (c: ReactNode) => isValidElement(c) && c.type === Dial;
  const dials = all.filter(isDial);
  const [picture, ...rest] = all.filter((c) => !isDial(c));
  return (
    <section className="scene">
      <div className="scene-text">
        <span className="scene-n">{n}</span>
        <h2>{title}</h2>
        <div>{text}</div>
      </div>
      <div className="see">
        {picture}
        {dials.length > 0 && <div className="scene-dials">{dials}</div>}
        {rest}
      </div>
    </section>
  );
}

export function Bench({ controls, children }: { controls?: ReactNode; children: ReactNode }) {
  return (
    <div className={controls ? 'bench' : 'bench solo'}>
      {controls && <div className="controls">{controls}</div>}
      <div className="see">{children}</div>
    </div>
  );
}

export function TestIt({ children }: { children: ReactNode }) {
  return (
    <div className="testit">
      <div className="eyebrow">Now test it</div>
      <h2>{children}</h2>
    </div>
  );
}

export function NextChapter({ path }: { path: string }) {
  const next = CHAPTERS[CHAPTERS.findIndex((c) => c.path === path) + 1];
  return (
    <div className="wrap next">
      {next ? (
        <Link to={next.path}>
          <span className="eyebrow">Next: {next.short}</span>
          <strong>{next.question} &rarr;</strong>
        </Link>
      ) : (
        <Link to="/">
          <span className="eyebrow">The end of the story</span>
          <strong>Back to the start &rarr;</strong>
        </Link>
      )}
    </div>
  );
}

/** A looping slow-motion clock. */
export function useClock(duration: number, rate = 0.35) {
  const [time, setTime] = useState(0);
  const paused = usePaused();
  useEffect(() => {
    if (paused) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setTime((t) => (t > duration + 0.25 ? 0 : t + dt * rate));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [duration, rate, paused]);
  return Math.min(time, duration);
}
