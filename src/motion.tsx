// One switch for everything that moves, remembered between visits.
import { ReactNode, useCallback, useEffect, useState, useSyncExternalStore } from 'react';

const KEY = 'bowling-lab-paused';
const listeners = new Set<() => void>();
const read = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false; // storage blocked: the switch still works, it just is not remembered
  }
};
let paused = read();
const apply = () => document.body.classList.toggle('paused', paused);
apply();

export function setPaused(value: boolean) {
  paused = value;
  try {
    localStorage.setItem(KEY, value ? '1' : '0');
  } catch {
    /* see read() */
  }
  apply();
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const usePaused = () => useSyncExternalStore(subscribe, () => paused);

/**
 * Play state for an animation with its own button. While the site is paused, pressing its
 * play button moves that animation alone.
 */
export function usePlayer(autoplay: boolean) {
  const stopped = usePaused();
  const [wanted, setWanted] = useState(autoplay);
  const [alone, setAlone] = useState(false);
  useEffect(() => setAlone(false), [stopped]);
  const setPlaying = useCallback((value: boolean) => {
    setWanted(value);
    setAlone(value);
  }, []);
  return [stopped ? alone : wanted, setPlaying] as const;
}

/** For SVG animations, which CSS cannot stop. */
export function Moving({ children }: { children: ReactNode }) {
  return usePaused() ? null : <>{children}</>;
}

export function PauseButton() {
  const stopped = usePaused();
  const text = stopped ? 'Play animations' : 'Pause animations';
  return (
    <button type="button" className="key motion" aria-label={text} title={text} onClick={() => setPaused(!stopped)}>
      <span aria-hidden="true">{stopped ? '▶' : '❚❚'}</span>
      <span className="long" aria-hidden="true">{text}</span>
    </button>
  );
}
