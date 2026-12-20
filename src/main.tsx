import { PauseButton } from './motion';
import { ReactNode, StrictMode, Suspense, lazy, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import '@fontsource/fraunces/500.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import 'katex/dist/katex.min.css';
import './styles/app.css';
import { CHAPTERS } from './story';

const Flight = lazy(() => import('./pages/Flight'));
const Spin = lazy(() => import('./pages/Spin'));
const Home = lazy(() => import('./pages/Home'));
const SwingLab = lazy(() => import('./pages/SwingLab'));
const CloudyDays = lazy(() => import('./pages/CloudyDays'));
const SeamMovement = lazy(() => import('./pages/SeamMovement'));
const FullDelivery = lazy(() => import('./pages/FullDelivery'));
const Aerodynamics = lazy(() => import('./pages/Aerodynamics'));
const Wobble = lazy(() => import('./pages/Wobble'));

/** The header's height changes as it wraps, so tell the stylesheet what it is. */
function Header({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const measure = () => {
      const pinned = getComputedStyle(el).position === 'sticky';
      document.documentElement.style.setProperty('--header', `${pinned ? el.offsetHeight : 0}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return <header className="top" ref={ref}>{children}</header>;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const chapter = CHAPTERS.find((c) => c.path === pathname);
    document.title = chapter ? `${chapter.title} · Bowling Lab` : 'Bowling Lab: the physics of cricket bowling';
  }, [pathname]);
  return null;
}

// Hash routing, so GitHub Pages needs no server rewrites.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* not v7_startTransition: the animated pages update every frame and hold a transition back for seconds */}
    <HashRouter future={{ v7_startTransition: false, v7_relativeSplatPath: true }}>
      <ScrollTop />
      <Header>
        <div className="wrap">
          <NavLink to="/" className="brand"><i />Bowling Lab</NavLink>
          <div className="actions">
            <PauseButton />
            <a className="coffee" href="https://www.buymeacoffee.com/willjesuis" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">☕</span> <span className="coffee-long">Buy me a </span>coffee</a>
          </div>
          <nav className="main">
            <NavLink to="/" end>Home</NavLink>
            {CHAPTERS.map((c, i) => (
              <NavLink key={c.path} to={c.path}>{i + 1}. {c.short}</NavLink>
            ))}
          </nav>
        </div>
      </Header>
      <main>
        <Suspense fallback={<p className="wrap note">Loading…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/flight" element={<Flight />} />
            <Route path="/spin" element={<Spin />} />
            <Route path="/swing" element={<SwingLab />} />
            <Route path="/cloudy" element={<CloudyDays />} />
            <Route path="/seam" element={<SeamMovement />} />
            <Route path="/delivery" element={<FullDelivery />} />
            <Route path="/wobble" element={<Wobble />} />
            <Route path="/aerodynamics" element={<Aerodynamics />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <footer className="site">
        <div className="wrap">
          <p>Bowling Lab: cricket you can experiment with. Runs entirely in your browser. The models are educational simplifications, not CFD.</p>
          <p className="note">Small print: this site counts visits with <a href="https://www.goatcounter.com/" rel="noopener">GoatCounter</a>, a privacy-friendly counter that doesn’t use cookies, doesn’t store anything on your device and doesn’t follow you around other sites. It only counts anonymous page visits. Separately, if you pause the animations, your browser remembers that choice; it is never sent anywhere.</p>
        </div>
      </footer>
    </HashRouter>
  </StrictMode>,
);
