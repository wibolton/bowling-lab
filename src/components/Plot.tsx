import { clamp, Handle } from './Handle';

export interface Series {
  points: [number, number][];
  color: string;
  dashed?: boolean;
  label?: string;
}

const W = 520;
const L = 52;
const R = 12;
const T = 16;
const B = 36;

function ticks(lo: number, hi: number, n = 5) {
  const raw = (hi - lo) / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
  return out;
}

export function Plot(props: {
  series: Series[];
  xLabel: string;
  yLabel: string;
  height?: number;
  minSpan?: number;
  includeZero?: boolean;
  marker?: { x: number; y: number; color: string }[];
  fmtX?: (v: number) => string;
  onX?: (x: number) => void; // makes the first marker draggable
}) {
  const H = props.height ?? 240;
  const all = props.series.flatMap((s) => s.points);
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  if (props.includeZero) ys.push(0);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  let y0 = Math.min(...ys);
  let y1 = Math.max(...ys);
  const span = Math.max(y1 - y0, props.minSpan ?? 1e-6);
  const mid = (y0 + y1) / 2;
  y0 = mid - span * 0.55;
  y1 = mid + span * 0.55;
  const sx = (x: number) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R);
  const sy = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const fmt = (v: number) => String(Number(v.toPrecision(3)));
  return (
    <svg className="plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${props.yLabel} against ${props.xLabel}`}>
      {ticks(y0, y1, 4).map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="currentColor" opacity={v === 0 ? 0.45 : 0.13} />
          <text x={L - 6} y={sy(v) + 4} textAnchor="end">{fmt(v)}</text>
        </g>
      ))}
      {ticks(x0, x1, 6).map((v) => (
        <g key={v}>
          <line y1={T} y2={H - B} x1={sx(v)} x2={sx(v)} stroke="currentColor" opacity={0.08} />
          <text x={sx(v)} y={H - B + 14} textAnchor="middle">{props.fmtX ? props.fmtX(v) : fmt(v)}</text>
        </g>
      ))}
      <text x={W - R} y={H - 4} textAnchor="end">{props.xLabel}</text>
      <text x={4} y={11}>{props.yLabel}</text>
      {props.series.map((s, i) => (
        <polyline
          key={i}
          fill="none"
          stroke={s.color}
          strokeWidth={2.2}
          strokeDasharray={s.dashed ? '5 5' : undefined}
          points={s.points.map((p) => `${sx(p[0])},${sy(p[1])}`).join(' ')}
        />
      ))}
      {props.marker?.map((m, i) => (
        <circle key={i} cx={sx(m.x)} cy={sy(m.y)} r={5} fill={m.color} stroke="currentColor" />
      ))}
      {props.onX && props.marker?.[0] && (
        <Handle
          x={sx(props.marker[0].x)}
          y={sy(props.marker[0].y)}
          label="Move along the curve"
          onDrag={(px) => props.onX!(clamp(x0 + ((px - L) / (W - L - R)) * (x1 - x0), x0, x1))}
          onNudge={(dx) => props.onX!(clamp(props.marker![0].x + dx * (x1 - x0) * 0.02, x0, x1))}
        />
      )}
      {props.series.filter((s) => s.label).map((s, i) => (
        <g key={s.label}>
          <line x1={W - R - 120} x2={W - R - 100} y1={T + 8 + i * 14} y2={T + 8 + i * 14} stroke={s.color} strokeWidth={3} strokeDasharray={s.dashed ? '4 3' : undefined} />
          <text x={W - R - 94} y={T + 12 + i * 14}>{s.label}</text>
        </g>
      ))}
    </svg>
  );
}
