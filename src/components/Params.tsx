// What each slider physically is: one sentence and a tiny picture that moves with the value.
import { Moving } from '../motion';
import { ReactNode } from 'react';

type Draw = (f: number, v: number) => ReactNode; // f is the slider position, 0 to 1
interface Param { match: RegExp; what: string; draw: Draw }

const LINE = 'var(--cream)';
const ball = (cx = 24, cy = 24, r = 11) => <circle cx={cx} cy={cy} r={r} fill="var(--red)" />;
const arrow = (x1: number, y1: number, x2: number, y2: number, c = 'var(--brass)') => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const tip = (d: number) => `${x2 - 7 * Math.cos(a + d)},${y2 - 7 * Math.sin(a + d)}`;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={2.5} />
      <polygon points={`${x2},${y2} ${tip(0.45)} ${tip(-0.45)}`} fill={c} />
    </g>
  );
};
const angled = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return (
    <g>
      <line x1={8} y1={24} x2={44} y2={24} stroke={LINE} strokeDasharray="3 3" opacity={0.5} />
      {arrow(8, 24, 8 + 34 * Math.cos(a), 24 - 34 * Math.sin(a))}
      {ball(8, 24, 6)}
    </g>
  );
};
const seamBall = (rot: number, label?: string) => (
  <g>
    {ball(24, 24, 18)}
    <line x1={24} y1={6} x2={24} y2={42} stroke="#f3ead8" strokeWidth={4} strokeDasharray="4 1.5" transform={`rotate(${rot} 24 24)`} />
    {label && <text x={2} y={46}>{label}</text>}
  </g>
);
const spinning = (f: number, extra?: ReactNode) => (
  <g>
    {ball()}
    <g>
      <path d="M 24 7 A 17 17 0 1 1 7 24" fill="none" stroke="var(--brass)" strokeWidth={2.5} />
      <polygon points="7,18 2,28 12,28" fill="var(--brass)" />
      {f > 0.01 && <Moving><animateTransform attributeName="transform" type="rotate" from="0 24 24" to="360 24 24" dur={`${(0.5 / f).toFixed(2)}s`} repeatCount="indefinite" /></Moving>}
    </g>
    {extra}
  </g>
);
const drops = (n: number, c: string) => (
  <g fill={c}>
    {Array.from({ length: n }, (_, i) => (
      <circle key={i} cx={6 + ((i * 17) % 37)} cy={6 + ((i * 29) % 37)} r={2.5} />
    ))}
  </g>
);
const ground = (inner: ReactNode) => (
  <g>
    <rect x={2} y={30} width={44} height={14} fill="#b89a6a" />
    {inner}
  </g>
);

const PARAMS: Param[] = [
  { match: /wobble size/i, what: 'How far the seam rocks each side of its average as the ball turns.', draw: (f) => <g>{seamBall(-40 * f)}<g opacity={0.5}>{seamBall(40 * f)}</g></g> },
  { match: /timing of the rock/i, what: 'Where in its rock the seam is as the ball leaves the hand.', draw: (f) => <g><circle cx={24} cy={24} r={16} fill="none" stroke={LINE} strokeWidth={2} /><circle cx={24 + 16 * Math.sin(f * 6.283)} cy={24 - 16 * Math.cos(f * 6.283)} r={5} fill="var(--brass)" /></g> },
  { match: /moment/i, what: 'Time since the ball left the hand.', draw: (f) => <g><circle cx={24} cy={24} r={18} fill="none" stroke={LINE} strokeWidth={2} /><line x1={24} y1={24} x2={24 + 14 * Math.sin(f * 6.28)} y2={24 - 14 * Math.cos(f * 6.28)} stroke="var(--brass)" strokeWidth={3} /></g> },
  { match: /speed at impact/i, what: 'How fast the ball is travelling as it hits the ground.', draw: (f) => <g>{arrow(4, 8, 14 + 28 * f, 36)}<rect x={2} y={40} width={44} height={4} fill="#b89a6a" /></g> },
  { match: /wind speed/i, what: 'How fast the air itself is moving. The ball feels its speed relative to that air.', draw: (f) => <g>{[12, 24, 36].map((y) => <g key={y}>{arrow(4, y, 14 + 30 * f, y, 'var(--sky)')}</g>)}</g> },
  { match: /wind blowing/i, what: 'Which way the wind blows, seen from above. Up is from bowler to batter.', draw: (_f, v) => <g transform={`rotate(${-v} 24 24)`}>{arrow(24, 42, 24, 6, 'var(--sky)')}</g> },
  { match: /speed/i, what: 'How fast the ball leaves the hand. Forces from the air grow with its square.', draw: (f) => <g>{ball(10, 24, 8)}{arrow(18, 24, 24 + 22 * f, 24)}</g> },
  { match: /release angle/i, what: 'The direction the ball leaves the hand, above or below level. It decides where it pitches.', draw: (_f, v) => angled(v * 6) },
  { match: /descent/i, what: 'How steeply the ball is coming down when it hits the pitch.', draw: (_f, v) => <g>{arrow(4, 40 - 1.5 * v, 40, 40)}<rect x={2} y={40} width={44} height={4} fill="#b89a6a" /></g> },
  { match: /release height/i, what: 'How high above the ground the ball leaves the hand.', draw: (f) => <g><line x1={4} x2={44} y1={44} y2={44} stroke="#b89a6a" strokeWidth={4} />{ball(24, 36 - 30 * f, 6)}<line x1={24} x2={24} y1={42 - 30 * f} y2={44} stroke={LINE} strokeDasharray="3 3" /></g> },
  { match: /seam lean/i, what: 'How far the seam is tipped from upright, seen from in front. Lean it and leather lands instead.', draw: (_f, v) => seamBall(v) },
  { match: /seam angle/i, what: 'Which way the seam points compared with the flight, seen from above.', draw: (_f, v) => seamBall(v) },
  { match: /spin axis/i, what: 'The line the ball spins around. Upright seam spin is level; tip it and the push turns sideways.', draw: (_f, v) => <g>{ball(24, 24, 14)}<line x1={3} x2={45} y1={24} y2={24} stroke={LINE} strokeWidth={2} strokeDasharray="4 3" transform={`rotate(${v} 24 24)`} /></g> },
  { match: /sidespin/i, what: 'Spin from the fingers or wrist. It grips the pitch and turns the ball.', draw: (f) => spinning(Math.abs(f - 0.5) * 2) },
  { match: /spin/i, what: 'How many times a minute the ball turns. It keeps the seam steady and bends the path.', draw: (f) => spinning(f) },
  { match: /wear|worn/i, what: 'How scuffed the leather is. Rough leather stirs the air next to it sooner.', draw: (f) => <g>{ball(24, 24, 18)}<g transform="translate(9 9) scale(0.62)">{drops(Math.round(f * 24), '#f3ead8')}</g></g> },
  { match: /\bshine/i, what: 'Fielders polish one half. This is how different the two sides have become, and which is shiny.', draw: (_f, v) => <g>{ball(24, 24, 18)}<path d={v >= 0 ? 'M24 6 A18 18 0 0 0 24 42 Z' : 'M24 6 A18 18 0 0 1 24 42 Z'} fill="#fff" opacity={Math.abs(v) * 0.6} /></g> },
  { match: /initial line/i, what: 'The sideways direction the ball is aimed at release, seen from above.', draw: (_f, v) => <g transform={`rotate(${-v * 10} 24 40)`}>{arrow(24, 40, 24, 6)}{ball(24, 40, 6)}</g> },
  { match: /turbulence added/i, what: 'Our guess at how much sun-warmed ground churns the air. Nobody has measured it at a ground.', draw: (f) => <path d={`M4 24 ${[12, 20, 28, 36, 44].map((x, i) => `L${x} ${24 + (i % 2 ? 1 : -1) * 16 * f}`).join(' ')}`} fill="none" stroke="var(--sky)" strokeWidth={2.5} /> },
  { match: /turbulence/i, what: 'How churned-up the oncoming air is, as a share of the ball’s speed.', draw: (f) => <g>{[14, 24, 34].map((y) => <path key={y} d={`M4 ${y} q6 ${-9 * f} 12 0 t12 0 t12 0`} fill="none" stroke="var(--sky)" strokeWidth={2} />)}</g> },
  { match: /humidity/i, what: 'How much water vapour the air holds, compared with the most it could hold.', draw: (f) => drops(Math.round(f * 22) + 1, 'var(--sky)') },
  { match: /pitch moisture/i, what: 'Water held in the soil of the pitch, by weight.', draw: (f) => ground(<g transform="translate(0 30) scale(1 0.3)">{drops(Math.round(f * 20), '#2d63b8')}</g>) },
  { match: /cloud/i, what: 'How much of the sky is covered. It blocks the sun from heating the ground.', draw: (f) => <g><circle cx={16} cy={18} r={10} fill="var(--brass)" /><g fill="#b9b7c4" opacity={0.25 + 0.75 * f}><circle cx={22} cy={30} r={4 + 8 * f} /><circle cx={34} cy={28} r={5 + 10 * f} /></g></g> },
  { match: /temperature/i, what: 'Warmth of the air. Warm air is thinner and a little stickier.', draw: (f) => <g><rect x={20} y={4} width={8} height={32} rx={4} fill="none" stroke={LINE} /><rect x={22} y={34 - 28 * f} width={4} height={28 * f + 4} fill="var(--red-hi)" /><circle cx={24} cy={39} r={7} fill="var(--red-hi)" /></g> },
  { match: /air pressure/i, what: 'How squeezed the air is. More pressure packs in more air, so it pushes harder.', draw: (f) => drops(Math.round(6 + f * 20), 'var(--cream-dim)') },
  { match: /grass cover/i, what: 'How much live grass is left on the surface.', draw: (f) => ground(<g stroke="var(--green)" strokeWidth={2}>{Array.from({ length: Math.round(f * 14) }, (_, i) => <line key={i} x1={4 + i * 3} x2={5 + i * 3} y1={30} y2={20} />)}</g>) },
  { match: /roughness/i, what: 'How broken and uneven the top of the pitch is.', draw: (f) => <g><path d={`M2 30 ${Array.from({ length: 11 }, (_, i) => `L${2 + i * 4.4} ${30 - (i % 2) * 10 * f}`).join(' ')} L46 44 L2 44 Z`} fill="#b89a6a" /></g> },
  { match: /grass helps/i, what: 'An idea to test, not a known fact: does grass let the seam grip harder or slip?', draw: () => <text x={18} y={32} style={{ fontSize: 24 }}>?</text> },
  { match: /hardness/i, what: 'How firm the pitch is. A hard one dents less and gives more bounce back.', draw: (f) => ground(<g>{ball(24, 24 + 10 * (1 - f), 9)}</g>) },
];

export function describe(label: string) {
  return PARAMS.find((p) => (label.startsWith('Hypothesis: grass') ? p.match.source === 'grass helps' : p.match.test(label)));
}
