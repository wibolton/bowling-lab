import { usePaused } from '../motion';
import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Link } from 'react-router-dom';
import { CricketBall, Lights } from '../components/Ball';
import { References, Tex } from '../components/ui';
import { CHAPTERS } from '../story';

export default function Home() {
  const paused = usePaused();
  const frameloop = paused ? 'demand' : 'always';
  return (
    <>
      <div className="wrap">
        <div className="hero">
          <div>
            <div className="eyebrow">An interactive physics laboratory</div>
            <h1>What makes a cricket ball move?</h1>
            <p>About five and a half ounces of cork and leather, a raised seam and a lot of fast air. Why can the same bowler, with the same ball, get a different result on a different day?</p>
            <Link to="/flight" className="begin">Begin with a ball and nothing else &rarr;</Link>
          </div>
          <div className="ball">
            <Canvas frameloop={frameloop} camera={{ position: [0, 0.6, 3.6], fov: 38 }} dpr={[1, 2]}>
              <Lights />
              <group rotation={[0.45, 0.9, 0.3]}>
                <CricketBall offRough={0.05} legRough={0.6} spin={paused ? 0 : 0.5} />
              </group>
              <OrbitControls enableZoom={false} enablePan={false} />
            </Canvas>
          </div>
        </div>

        <section className="block">
          <div className="eyebrow">A single equation, growing</div>
          <h2>One idea at a time</h2>
          <p>We start with a ball falling, where everything can be worked out by hand. Then we add the air, the seam, spin, the weather and the pitch, one piece each, until you can bowl the whole delivery.</p>
          <ol className="experiments">
            {CHAPTERS.map((c, i) => (
              <li key={c.path}>
                <span className="n">{String(i + 1).padStart(2, '0')}</span>
                <h3><Link to={c.path}>{c.short} &rarr;</Link></h3>
                <div>
                  <p>{c.question}</p>
                  <Tex>{c.eq}</Tex>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <References ids={['grimshaw', 'mehta2005', 'mehta1985', 'mcc']} />
    </>
  );
}
