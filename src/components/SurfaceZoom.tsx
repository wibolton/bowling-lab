// A magnified strip of the ball's surface. Smooth layers when laminar, churning when turbulent.
// The wiggles are a cartoon; how far along the transition we are comes from the model.

export function SurfaceZoom({ turbulence, mph }: { turbulence: number; mph: number }) {
  const layers = [0, 1, 2, 3, 4];
  const path = (i: number) => {
    const y = 150 - i * 26;
    // churn is strongest near the surface
    const amp = turbulence * (13 - i * 1.6);
    const pts: string[] = [];
    for (let x = 0; x <= 420; x += 6) {
      const wiggle = Math.sin(x * 0.11 + i * 2.1) + 0.7 * Math.sin(x * 0.29 + i * 4.3);
      pts.push(`${x},${(y + amp * wiggle * 0.7).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const word = turbulence < 0.2 ? 'smooth layers (laminar)' : turbulence > 0.8 ? 'churning (turbulent)' : 'starting to break up';
  return (
    <>
      <p className="flowcap">Zoomed right in on the leather: <b>{word}</b></p>
      <svg className="flow" viewBox="0 0 420 200" role="img" aria-label={`Air next to the leather: ${word}`}>
      {layers.map((i) => (
        <polyline key={i} className="stream" points={path(i)} fill="none" stroke="var(--sky)" strokeWidth={3} opacity={0.45 + i * 0.12} style={{ animationDuration: `${((40 / mph) * (1.6 - i * 0.2)).toFixed(3)}s` }} />
      ))}
      <rect x={0} y={168} width={420} height={22} fill="var(--red)" />
      <text x={210} y={183} textAnchor="middle" style={{ fill: '#f3ead8' }}>surface of the ball</text>
      </svg>
    </>
  );
}

/** Where this delivery sits between "stickiness wins" and "momentum wins". */
export function ReScale({ re }: { re: number }) {
  const at = 20 + (Math.min(2.5, Math.max(0.5, re / 1e5)) - 0.5) * 190;
  return (
    <svg className="flow" viewBox="0 0 420 70" role="img" aria-label={`Reynolds number ${Math.round(re)}`}>
      <text x={at} y={14} textAnchor="middle">{Math.round(re / 1000) * 1000 >= 1000 ? (Math.round(re / 1000) * 1000).toLocaleString() : Math.round(re)}</text>
      <line x1={20} x2={400} y1={34} y2={34} stroke="currentColor" strokeWidth={2} />
      <circle cx={at} cy={34} r={9} fill="var(--brass)" />
      <text x={20} y={60}>low: air stays orderly</text>
      <text x={400} y={60} textAnchor="end">high: air breaks up</text>
    </svg>
  );
}
