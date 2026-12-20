import { usePaused } from '../motion';
import { useEffect } from 'react';
import { Line, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CricketBall, Lights } from './Ball';
import { DEG } from '../physics/constants';
import { sideRoughness } from '../physics/swing';
import { Delivery, Flight, Sample, Vec3, positionAt } from '../physics/trajectory';

export const FORCE_COLOURS = { drag: '#7db4ff', swing: '#7fc79a', magnus: '#e8b04b', gravity: '#f3ead8' };

const toThree = (p: Vec3) => new THREE.Vector3(p[0], p[2], -p[1]);

function Arrow({ force, color }: { force: Vec3; color: string }) {
  const v = toThree(force);
  const len = v.length() * 0.9; // scene units per newton
  if (len < 0.04) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  return (
    <group quaternion={q}>
      <mesh position={[0, 1.15 + len / 2, 0]}>
        <cylinderGeometry args={[0.025, 0.025, len, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, 1.15 + len + 0.1, 0]}>
        <coneGeometry args={[0.085, 0.22, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

/** Ball held still in its own frame, air effects shown as force arrows. */
/** Zoom out in a tall, narrow box so the ball and its force arrows stay in view. */
function FitWidth() {
  const { camera, size } = useThree();
  useEffect(() => {
    camera.zoom = Math.min(1, (size.width / size.height) * 0.9);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

export function BallView({ delivery, sample, spinning, spinSpeed }: { delivery: Delivery; sample: Sample; spinning: boolean; spinSpeed: number }) {
  const rough = sideRoughness(delivery.wear, delivery.shine);
  const paused = usePaused();
  const frameloop = paused && !spinning ? 'demand' : 'always';
  return (
    <Canvas frameloop={frameloop} camera={{ position: [-4.4, 2.1, 1.7], fov: 38 }} dpr={[1, 2]}>
      <Lights />
      <FitWidth />
      <group rotation={[delivery.tiltDeg * DEG, 0, 0]}>
        <group rotation={[0, delivery.seamDeg * DEG, 0]}>
          {/* real spin is far too fast to see, so it is slowed to 3% */}
          <CricketBall offRough={rough.off} legRough={rough.leg} spin={spinning ? spinSpeed : 0} />
        </group>
      </group>
      <Arrow force={sample.forces.drag} color={FORCE_COLOURS.drag} />
      <Arrow force={sample.forces.swing} color={FORCE_COLOURS.swing} />
      <Arrow force={sample.forces.magnus} color={FORCE_COLOURS.magnus} />
      <Arrow force={sample.forces.gravity} color={FORCE_COLOURS.gravity} />
      <Line points={[[-3, 0, 0], [3, 0, 0]]} color="#f3ead8" dashed dashSize={0.15} gapSize={0.12} transparent opacity={0.35} />
      <OrbitControls enablePan={false} minDistance={3} maxDistance={9} />
    </Canvas>
  );
}

export interface Tracked {
  flight: Flight;
  delivery: Delivery;
  color: string;
}

const CAMERAS = {
  bowler: { position: [-5, 3.2, 0.01], target: [10, 0.6, 0], fov: 36 },
  above: { position: [8.8, 19, 0.01], target: [9, 0, 0], fov: 52 },
  side: { position: [9, 3, 17], target: [9, 0.8, 0], fov: 45 },
  arm: { position: [-9, 4.2, 0.01], target: [12, 0.4, 0], fov: 20 },
  stumps: { position: [22.6, 1.5, 0.7], target: [16, 0.5, 0], fov: 40 },
} as const;
export type CameraName = keyof typeof CAMERAS;

function Stumps({ x }: { x: number }) {
  return (
    <>
      {[-0.095, 0, 0.095].map((z) => (
        <mesh key={z} position={[x, 0.36, z]}>
          <cylinderGeometry args={[0.019, 0.019, 0.72, 10]} />
          <meshStandardMaterial color="#e8d3a2" />
        </mesh>
      ))}
    </>
  );
}

export function PitchView({ tracked, time, camera, exaggerate }: { tracked: Tracked[]; time: number; camera: CameraName; exaggerate: number }) {
  const cam = CAMERAS[camera];
  const frameloop = usePaused() ? 'demand' : 'always';
  const path = (s: { p: Vec3 }) => toThree([s.p[0], s.p[1] * exaggerate, s.p[2]]);
  return (
    <Canvas key={camera} frameloop={frameloop} camera={{ position: [...cam.position], fov: cam.fov }} dpr={[1, 2]}>
      <Lights />
      <mesh position={[8.84, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[23, 3.05]} />
        <meshStandardMaterial color="#b89a6a" roughness={1} />
      </mesh>
      <mesh position={[8.84, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[34, 16]} />
        <meshStandardMaterial color="#1f4b3a" roughness={1} />
      </mesh>
      {[0, 17.7].map((x) => (
        <Line key={x} points={[[x, 0, -1.52], [x, 0, 1.52]]} color="#f3ead8" lineWidth={2} />
      ))}
      <Line points={[[0, 0, 0], [18.9, 0, 0]]} color="#f3ead8" transparent opacity={0.3} />
      <Stumps x={-1.22} />
      <Stumps x={18.92} />
      {tracked.map(({ flight, delivery, color }, i) => {
        const now = positionAt(flight, time);
        const rough = sideRoughness(delivery.wear, delivery.shine);
        return (
          <group key={i}>
            <Line points={flight.samples.map(path)} color={color} lineWidth={1.5} transparent opacity={0.45} />
            <Line points={[...flight.samples.filter((s) => s.t <= time), now].map(path).concat(path(now))} color={color} lineWidth={3.5} />
            <group position={path(now)} rotation={[delivery.tiltDeg * DEG, delivery.seamDeg * DEG, -time * 20]} scale={0.1}>
              <CricketBall offRough={rough.off} legRough={rough.leg} />
            </group>
          </group>
        );
      })}
      <OrbitControls target={[...cam.target]} />
    </Canvas>
  );
}
