// A grab point inside an SVG picture. Works with mouse, touch and arrow keys.
import { PointerEvent, useEffect, useRef } from 'react';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const snap = (v: number, step: number) => Number((Math.round(v / step) * step).toFixed(6));

export function Handle(props: {
  x: number;
  y: number;
  label: string;
  onDrag: (x: number, y: number) => void; // in the picture's own coordinates
  onNudge: (dx: number, dy: number) => void; // -1, 0 or 1 from the arrow keys
}) {
  const ref = useRef<SVGGElement>(null);
  const dragging = useRef(false);

  // On phones a sideways or upwards finger drag scrolls the page instead of moving the
  // handle. touch-action stops that in most browsers, but not reliably on iOS, so cancel
  // the touch scroll directly while a drag is in progress. This needs a non-passive listener.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const block = (e: TouchEvent) => {
      if (dragging.current && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchmove', block, { passive: false });
    return () => el.removeEventListener('touchmove', block);
  }, []);

  const move = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement!;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    props.onDrag(p.x, p.y);
  };
  const release = () => {
    dragging.current = false;
  };
  return (
    <g
      ref={ref}
      className="handle"
      tabIndex={0}
      role="button"
      aria-label={`${props.label}. Drag, or use the arrow keys.`}
      onPointerDown={(e) => {
        e.preventDefault();
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={(e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (!d) return;
        e.preventDefault();
        props.onNudge(d[0], d[1]);
      }}
    >
      {/* a fingertip covers far more than a mouse pointer, so the invisible target is wide */}
      <circle cx={props.x} cy={props.y} r={26} fill="transparent" />
      <circle className="pulse" cx={props.x} cy={props.y} r={12} />
      <circle cx={props.x} cy={props.y} r={6} fill="var(--cream)" stroke="var(--red)" strokeWidth={3} />
    </g>
  );
}
