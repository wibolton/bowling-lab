// Same ball, two speeds: where each side's skin of air lets go. Angles come from the model;
// the thickness of the band is a cartoon (smooth: thin, churning: thicker, churning after the seam: thickest).
import { reynolds } from '../physics/aero';
import { DEFAULT_BALL as ball, DEG, MPH } from '../physics/constants';
import { Side, swingState } from '../physics/swing';

const CY = 100;
const R = 52;

function Skin({ cx, side, dir, seam }: { cx: number; side: Side; dir: 1 | -1; seam: boolean }) {
  const churning = side.turbulence > 0.5;
  const width = !churning ? 4 : seam ? 17 : 8;
  const at = (deg: number, r: number) => `${cx + dir * r * Math.sin(deg * DEG)},${CY - r * Math.cos(deg * DEG)}`;
  const r = R + width / 2 + 1;
  const end = side.separationDeg;
  const [x, y] = at(end, r).split(',').map(Number);
  return (
    <g>
      <path d={`M ${at(seam ? 20 : 4, r)} A ${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${at(end, r)}`} fill="none" stroke="var(--sky)" strokeWidth={width} strokeDasharray={churning ? '3 2' : undefined} />
      {/* the air carries on in a straight line once it lets go */}
      <line className="stream" x1={x} y1={y} x2={x + dir * 85 * Math.cos(end * DEG)} y2={y + 85 * Math.sin(end * DEG)} stroke="var(--sky)" strokeWidth={2.5} />
      <circle cx={x} cy={y} r={5} fill="var(--brass)" />
      <text x={cx + dir * 78} y={CY - 26} textAnchor="middle">{end.toFixed(0)}&#176;</text>
    </g>
  );
}

function Panel({ cx, mph, title }: { cx: number; mph: number; title: string }) {
  const s = swingState(ball, reynolds(ball, mph * MPH), { seamDeg: 20, wear: 0.05, shine: 0, tiltDeg: 0 });
  const dir = s.cs > 0 ? -1 : 1; // off is drawn on the left
  return (
    <g>
      <text x={cx} y={14} textAnchor="middle">{title}: {mph} mph</text>
      <circle cx={cx} cy={CY} r={R} fill="var(--red)" />
      <line x1={cx - R * Math.sin(20 * DEG)} y1={CY - R * Math.cos(20 * DEG)} x2={cx + R * Math.sin(20 * DEG)} y2={CY + R * Math.cos(20 * DEG)} stroke="#f3ead8" strokeWidth={4} strokeDasharray="5 2" />
      <Skin cx={cx} side={s.off} dir={-1} seam />
      <Skin cx={cx} side={s.leg} dir={1} seam={false} />
      <line x1={cx} y1={CY} x2={cx + dir * 30} y2={CY} stroke="#7fc79a" strokeWidth={6} />
      <polygon points={`${cx + dir * 42},${CY} ${cx + dir * 28},${CY - 9} ${cx + dir * 28},${CY + 9}`} fill="#7fc79a" />
      <text x={cx} y={218} textAnchor="middle">pushed {dir < 0 ? 'OFF, to the seam' : 'LEG, away from it'}</text>
    </g>
  );
}

export function ReverseWhy() {
  return (
    <svg className="flow" viewBox="0 0 600 224" role="img" aria-label="Conventional swing and reverse swing compared: which side lets go later">
      <Panel cx={150} mph={75} title="Ordinary swing" />
      <Panel cx={450} mph={105} title="Reverse swing" />
    </svg>
  );
}
