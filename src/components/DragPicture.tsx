// The ball seen from the side, with the air's push and the ball's weight drawn to the same scale.
import { clamp, Handle } from './Handle';

const CX = 250;
const CY = 110;
const PX = 85; // picture units per newton

export function DragPicture({ mph, drag, weight, onSpeed }: { mph: number; drag: number; weight: number; onSpeed: (mph: number) => void }) {
  const tip = CX - drag * PX;
  return (
    <svg className="flow" viewBox="0 0 440 280" role="img" aria-label={`Air pushes back with ${drag.toFixed(2)} newtons; the ball weighs ${weight.toFixed(2)} newtons`}>
      {[40, 66, 92, 128, 154, 180].map((y, i) => (
        <line key={y} className="stream" x1={440} x2={0} y1={y} y2={y} stroke="currentColor" opacity={0.18} strokeWidth={2} style={{ animationDuration: `${(22 / mph + i * 0.004).toFixed(3)}s` }} />
      ))}
      <circle cx={CX} cy={CY} r={34} fill="var(--red)" />
      <path d={`M ${CX - 8} ${CY - 33} Q ${CX + 14} ${CY} ${CX - 8} ${CY + 33}`} fill="none" stroke="#f3ead8" strokeWidth={4} strokeDasharray="5 2" />

      <text x={CX + 46} y={CY - 12}>ball moving &#8594;</text>

      <line x1={CX - 34} y1={CY} x2={tip} y2={CY} stroke="var(--sky)" strokeWidth={7} />
      <polygon points={`${tip - 14},${CY} ${tip + 2},${CY - 11} ${tip + 2},${CY + 11}`} fill="var(--sky)" />
      <text x={CX - 30} y={CY - 46} textAnchor="end">air pushes back: {drag.toFixed(2)} N</text>

      <line x1={CX} y1={CY + 34} x2={CX} y2={CY + weight * PX} stroke="var(--cream)" strokeWidth={7} />
      <polygon points={`${CX},${CY + weight * PX + 14} ${CX - 11},${CY + weight * PX - 2} ${CX + 11},${CY + weight * PX - 2}`} fill="var(--cream)" />
      <text x={CX + 18} y={CY + weight * PX}>the ball&#8217;s weight: {weight.toFixed(2)} N</text>

      <Handle
        x={tip - 14}
        y={CY}
        label={`Bowling speed ${mph} miles per hour`}
        // drag grows roughly with the square of speed, so invert that to follow the pointer
        onDrag={(x) => onSpeed(Math.round(clamp(mph * Math.sqrt(Math.max(CX - 14 - x, 1) / Math.max(drag * PX, 1)), 30, 110)))}
        onNudge={(dx) => onSpeed(clamp(mph - dx, 30, 110))}
      />
    </svg>
  );
}
