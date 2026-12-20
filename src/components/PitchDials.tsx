import { Pitch } from '../physics/pitch';
import { Dial } from './ui';

export function PitchDials({ p, set }: { p: Pitch; set: (x: Partial<Pitch>) => void }) {
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  return (
    <>
      <Dial label="Pitch moisture" value={p.moisture} min={0.08} max={0.22} step={0.005} onChange={(moisture) => set({ moisture })} format={(v) => `${(v * 100).toFixed(1)}% water`} />
      <Dial label="Grass cover" value={p.grass} min={0} max={1} step={0.05} onChange={(grass) => set({ grass })} format={pct} />
      <Dial label="Surface roughness" value={p.roughness} min={0} max={1} step={0.05} onChange={(roughness) => set({ roughness })} format={pct} />
      <Dial label="Hardness" value={p.hardness} min={0} max={1} step={0.05} onChange={(hardness) => set({ hardness })} format={pct} />
      <Dial label="Hypothesis: grass helps the seam bite" value={p.grassGrip} min={-1} max={1} step={0.1} onChange={(grassGrip) => set({ grassGrip })} format={(v) => (v === 0 ? 'no effect' : v > 0 ? `helps ${v.toFixed(1)}` : `hinders ${(-v).toFixed(1)}`)} hint="Folklore says yes. Friction data say grass is slippery." />
    </>
  );
}
