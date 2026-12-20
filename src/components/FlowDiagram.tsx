// Plan view in the ball's own frame: ball travels up the page, air streams down it.
// Off side is on the left, as the bowler sees a right-hander.
// Separation angles come from the swing model; streamline and pressure shapes are illustrative.
import { clamp, Handle } from './Handle';
import { SwingState, Side } from '../physics/swing';

const CX = 200;
const CY = 175;
const R = 62;
const rad = Math.PI / 180;

/** Lateral offset of the potential-flow streamline h at downstream position X (both from the centre). */
function streamY(X: number, h: number) {
  let lo = Math.sqrt(Math.max(R * R - X * X, 0));
  let hi = h + R * 2;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    const r2 = X * X + m * m || 1;
    if (m * (1 - (R * R) / r2) > h) hi = m;
    else lo = m;
  }
  return lo;
}

/** sign -1 draws the left (off) side. */
function streamPath(sign: number, h: number, side: Side) {
  const a = side.separationDeg * rad;
  const xSep = -R * Math.cos(a);
  const pts: string[] = [];
  for (let X = -CY; X < xSep; X += 7) pts.push(`${CX + sign * streamY(X, h)},${CY + X}`);
  const ySep = streamY(xSep, h);
  const slope = Math.cos(a) / Math.sin(a); // surface tangent at separation
  for (let X = xSep; X <= 200; X += 7) {
    const d = X - xSep;
    pts.push(`${CX + sign * (ySep + slope * 70 * (1 - Math.exp(-d / 70)))},${CY + X}`);
  }
  return pts.join(' ');
}

const surface = (sign: number, deg: number, r = R) =>
  [CX + sign * r * Math.sin(deg * rad), CY - r * Math.cos(deg * rad)] as const;

/** Surface pressure shaped on sphere measurements: stronger suction when the layer is turbulent. */
function cp(deg: number, side: Side) {
  const a = Math.min(deg, side.separationDeg) * rad;
  const k = 1.4 + 0.85 * side.turbulence;
  return 1 - k * Math.sin(Math.min(a, Math.PI / 2)) ** 2;
}

function SideLayer({ sign, side }: { sign: number; side: Side }) {
  const start = side.trip > 0.05 ? 25 : 70;
  const layer: string[] = [];
  for (let d = 2; d <= side.separationDeg; d += 3) {
    const jag = d > start ? side.turbulence * (Math.floor(d / 3) % 2 ? 5 : 1) : 0;
    layer.push(surface(sign, d, R + 3 + jag).join(','));
  }
  const [sx, sy] = surface(sign, side.separationDeg);
  return (
    <g>
      {[20, 40, 60, 80, 100].map((d) => {
        const p = cp(d, side);
        const [x1, y1] = surface(sign, d, R + 10);
        const [x2, y2] = surface(sign, d, R + 10 + Math.abs(p) * 22);
        return <line key={d} x1={x1} y1={y1} x2={x2} y2={y2} stroke={p < 0 ? 'var(--sky)' : 'var(--red-hi)'} strokeWidth={4} opacity={0.75} />;
      })}
      <polyline points={layer.join(' ')} fill="none" stroke="var(--brass)" strokeWidth={2} />
      <circle cx={sx} cy={sy} r={5} fill="var(--brass)" stroke="currentColor" />
      <text x={sx + sign * 14} y={sy + 22} textAnchor={sign < 0 ? 'end' : 'start'}>
        sep {side.separationDeg.toFixed(0)}&#176;
      </text>
    </g>
  );
}

export function FlowDiagram({ aero, seamDeg, title, onSeam }: { aero: SwingState; seamDeg: number; title?: string; onSeam?: (deg: number) => void }) {
  const t = seamDeg * rad;
  const force = aero.cs * 420; // + is towards the off side (left)
  return (
    <figure>
      <svg className="flow" viewBox="0 0 400 390" role="img" aria-label={`Airflow around the ball. ${title ?? ''}`}>
        {[-1, 1].map((sign) => {
          const side = sign < 0 ? aero.off : aero.leg;
          return [4, 22, 46, 76, 112].map((h) => (
            <polyline key={sign + '-' + h} className="stream" fill="none" stroke="currentColor" opacity={0.4} points={streamPath(sign, h, side)} />
          ));
        })}
        <circle cx={CX} cy={CY} r={R} fill="var(--red)" />
        <line
          x1={CX - R * Math.sin(t)} y1={CY - R * Math.cos(t)} x2={CX + R * Math.sin(t)} y2={CY + R * Math.cos(t)}
          stroke="#f3ead8" strokeWidth={7} strokeDasharray="7 2"
        />
        <SideLayer sign={-1} side={aero.off} />
        <SideLayer sign={1} side={aero.leg} />
        {Math.abs(force) > 3 && (
          <g stroke="var(--green)" strokeWidth={6} fill="var(--green)">
            <line x1={CX} y1={CY} x2={CX - force} y2={CY} />
            <polygon stroke="none" points={`${CX - force - Math.sign(force) * 14},${CY} ${CX - force},${CY - 10} ${CX - force},${CY + 10}`} />
          </g>
        )}
        {onSeam && (
          <Handle
            x={CX - (R + 26) * Math.sin(t)}
            y={CY - (R + 26) * Math.cos(t)}
            label={`Seam angle ${seamDeg} degrees`}
            onDrag={(x, y) => onSeam(Math.round(clamp(Math.atan2(CX - x, Math.max(CY - y, 1)) / rad, -45, 45)))}
            onNudge={(dx) => onSeam(clamp(seamDeg - dx, -45, 45))}
          />
        )}
        <text x={8} y={16}>OFF</text>
        <text x={392} y={16} textAnchor="end">LEG</text>
        <text x={CX} y={16} textAnchor="middle">&#8593; ball travels</text>
        <text x={CX} y={382} textAnchor="middle">
          {Math.abs(aero.cs) < 0.005 ? 'no side force' : `force to ${aero.cs > 0 ? 'OFF' : 'LEG'}: C_S = ${Math.abs(aero.cs).toFixed(3)}`}
        </text>
      </svg>
      {title && <figcaption>{title}</figcaption>}
    </figure>
  );
}
