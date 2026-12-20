import { clamp, Handle, snap } from './Handle';
import { Flight, positionAt } from '../physics/trajectory';

export interface Arc {
  flight: Flight;
  color: string;
  label: string;
  dashed?: boolean;
}

const sx = (x: number) => 30 + (x / 19) * 560;
const sz = (z: number) => 190 - z * 62;

/** The pitch seen from the side, with the ball moving along each path. */
export interface Aim {
  mph: number;
  angle: number; // degrees, + upwards
  set: (mph: number, angle: number) => void;
}

const DRAW = 6; // the release angle is drawn this many times larger, so it can be grabbed

export function SideView({ arcs, time, shadows, aim }: { arcs: Arc[]; time: number; shadows?: boolean; aim?: Aim }) {
  return (
    <svg className="flow" viewBox="0 0 610 225" role="img" aria-label="Side view of the delivery">
      <line x1={0} x2={610} y1={192} y2={192} stroke="#b89a6a" strokeWidth={5} />
      {[0, 0.36].map((dz) => (
        <line key={dz} x1={sx(17.7 + 1.2) + dz * 6} x2={sx(17.7 + 1.2) + dz * 6} y1={190} y2={sz(0.72)} stroke="currentColor" strokeWidth={2} />
      ))}
      {arcs.map(({ flight, color, label, dashed }, i) => {
        const now = positionAt(flight, time);
        return (
          <g key={label}>
            <polyline fill="none" stroke={color} strokeWidth={2.5} strokeDasharray={dashed ? '6 5' : undefined} points={flight.samples.map((s) => `${sx(s.p[0])},${sz(s.p[2])}`).join(' ')} />
            <circle cx={sx(now.p[0])} cy={sz(now.p[2])} r={7} fill={color} />
            {shadows && (
              <g fill={color}>
                <circle cx={sx(now.p[0])} cy={204} r={5} />
                <circle cx={10} cy={sz(now.p[2])} r={5} />
                <line x1={sx(now.p[0])} y1={sz(now.p[2])} x2={sx(now.p[0])} y2={204} stroke={color} opacity={0.35} />
                <line x1={sx(now.p[0])} y1={sz(now.p[2])} x2={10} y2={sz(now.p[2])} stroke={color} opacity={0.35} />
              </g>
            )}
            <text x={300} y={16 + i * 15}>
              <tspan fill={color}>■ </tspan>
              {label}
            </text>
          </g>
        );
      })}
      {aim && (() => {
        const x0 = sx(0);
        const y0 = arcs[0] ? sz(arcs[0].flight.samples[0].p[2]) : sz(2.1);
        const len = aim.mph * 1.5;
        const a = (aim.angle * DRAW * Math.PI) / 180;
        const x = x0 + len * Math.cos(a);
        const y = y0 - len * Math.sin(a);
        return (
          <g>
            <line x1={x0} y1={y0} x2={x} y2={y} stroke="var(--red-hi)" strokeWidth={3} />
            <Handle
              x={x}
              y={y}
              label={`Release: ${aim.mph} mph at ${aim.angle} degrees`}
              onDrag={(px, py) =>
                aim.set(
                  Math.round(clamp(Math.hypot(px - x0, py - y0) / 1.5, 40, 100)),
                  snap(clamp((Math.atan2(y0 - py, Math.max(px - x0, 1)) * 180) / Math.PI / DRAW, -8, 3), 0.1),
                )
              }
              onNudge={(dx, dy) => aim.set(clamp(aim.mph + dx, 40, 100), snap(clamp(aim.angle + dy * 0.1, -8, 3), 0.1))}
            />
            <text x={x + 14} y={y - 8}>drag me</text>
          </g>
        );
      })()}
      <text x={sx(0)} y={220}>bowler</text>
      <text x={sx(17.7)} y={220} textAnchor="middle">batter</text>
    </svg>
  );
}
