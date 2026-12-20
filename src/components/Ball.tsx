// Procedural cricket ball. Local frame: seam lies in the XY plane, spin axis is local Z.
// Physics (x, y, z) maps to three.js (x, z, -y), so local +Z is the leg-side half.
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

/** Speckled height map: the rougher the side, the stronger it shows. */
function scuffTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 512, 512);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    const v = Math.floor(rnd() * 255);
    g.strokeStyle = `rgba(${v},${v},${v},0.5)`;
    g.lineWidth = 0.5 + rnd() * 2;
    const x = rnd() * 512;
    const y = rnd() * 512;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 18, y + (rnd() - 0.5) * 6);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

function Half({ start, roughness, map }: { start: number; roughness: number; map: THREE.Texture }) {
  const color = useMemo(() => new THREE.Color('#a3141f').lerp(new THREE.Color('#7a4038'), roughness), [roughness]);
  return (
    <mesh>
      <sphereGeometry args={[1, 64, 48, start, Math.PI]} />
      <meshPhysicalMaterial
        color={color}
        roughness={0.28 + 0.6 * roughness}
        clearcoat={1 - roughness}
        clearcoatRoughness={0.2}
        bumpMap={map}
        bumpScale={0.2 + 2.5 * roughness}
      />
    </mesh>
  );
}

function Stitches({ z, lean }: { z: number; lean: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 78;
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const r = Math.sqrt(1 - z * z) + 0.008;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      o.position.set(r * Math.cos(a), r * Math.sin(a), z);
      o.rotation.set(0, 0, a);
      o.rotateX(lean);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [z, lean]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <boxGeometry args={[0.018, 0.022, 0.065]} />
      <meshStandardMaterial color="#efe3c6" roughness={0.8} />
    </instancedMesh>
  );
}

export function CricketBall({ offRough, legRough, spin = 0 }: { offRough: number; legRough: number; spin?: number }) {
  const map = useMemo(scuffTexture, []);
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.z += spin * Math.min(dt, 0.05);
  });
  return (
    <group ref={ref}>
      <Half start={0} roughness={legRough} map={map} />
      <Half start={Math.PI} roughness={offRough} map={map} />
      <mesh>
        <torusGeometry args={[1, 0.028, 12, 160]} />
        <meshStandardMaterial color="#d8c49a" roughness={0.7} />
      </mesh>
      {[1, -1].flatMap((s) =>
        [0.055, 0.105, 0.155].map((z, i) => <Stitches key={s * z} z={s * z} lean={s * (i % 2 ? -0.6 : 0.6)} />),
      )}
    </group>
  );
}

export function Lights() {
  return (
    <>
      <hemisphereLight args={['#dbe6ff', '#3a1418', 0.9]} />
      <directionalLight position={[-3, 4, 3]} intensity={2.4} color="#fff3e0" />
      <directionalLight position={[4, 1, -3]} intensity={1.6} color="#7db4ff" />
    </>
  );
}
