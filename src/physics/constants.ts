// All quantities SI unless a name says otherwise.

export const G = 9.81; // m/s^2
export const MPH = 0.44704; // m/s per mph (exact)
export const DEG = Math.PI / 180;

export type Provenance = 'standard' | 'literature' | 'assumed';

export interface Ball {
  mass: number; // kg
  diameter: number; // m
  airDensity: number; // kg/m^3
  airViscosity: number; // Pa s
  cdLaminar: number;
  cdTurbulent: number;
  swingGain: number; // side-force coefficient at full separation asymmetry
  liftSlope: number; // dC_L/dS at small spin parameter
  liftMax: number;
  reSmooth: number; // transition Reynolds number, smooth undisturbed side
}

export const DEFAULT_BALL: Ball = {
  mass: 0.156,
  diameter: 0.072,
  airDensity: 1.2,
  airViscosity: 1.81e-5,
  cdLaminar: 0.5,
  cdTurbulent: 0.35,
  swingGain: 0.2,
  liftSlope: 0.6,
  liftMax: 0.35,
  reSmooth: 2.1e5,
};

/** Constants of the boundary-layer model. All are modelling choices, not measurements. */
export const BL = {
  phiLaminar: 82, // separation angle from the front stagnation point, degrees
  phiTurbulent: 120,
  thickening: 25, // degrees of earlier separation on a disturbed side at high Re
  roughnessShift: 0.45, // fractional drop in transition Re for a fully rough side
  seamShift: 0.55, // fractional drop in transition Re for an ideal seam trip
  transitionWidth: 1.2e4, // Re width of the laminar-to-turbulent blend
  thickenMid: 1.8e5,
  thickenWidth: 1.2e4,
  seamPeakDeg: 20, // seam angle of strongest trip (literature)
};

export interface BallParamInfo {
  key: keyof Ball;
  symbol: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  provenance: Provenance;
  source: string;
}

export const BALL_PARAMS: BallParamInfo[] = [
  { key: 'mass', symbol: 'm', label: 'Ball mass', unit: 'kg', min: 0.13, max: 0.17, step: 0.001, provenance: 'standard', source: 'MCC Law 4 allows 155.9 to 163 g for the men\u2019s ball.' },
  { key: 'diameter', symbol: 'D', label: 'Diameter', unit: 'm', min: 0.065, max: 0.075, step: 0.0005, provenance: 'standard', source: 'Law 4 circumference 22.4 to 22.9 cm, so D is 71.3 to 72.9 mm.' },
  { key: 'airDensity', symbol: '\u03c1', label: 'Air density', unit: 'kg/m\u00b3', min: 0.9, max: 1.3, step: 0.01, provenance: 'standard', source: 'Near sea level about 1.2; lower at altitude.' },
  { key: 'airViscosity', symbol: '\u03bc', label: 'Air viscosity', unit: 'Pa\u00b7s', min: 1.7e-5, max: 1.95e-5, step: 1e-7, provenance: 'standard', source: 'Dry air at roughly 20 \u00b0C.' },
  { key: 'cdLaminar', symbol: 'C_{D,lam}', label: 'Drag coefficient, laminar', unit: '', min: 0.3, max: 0.7, step: 0.01, provenance: 'literature', source: 'Spheres below the drag crisis sit near 0.5 (Achenbach 1972); tests on a new cricket ball give 0.4 to 0.48 (Shah and Mittal 2023).' },
  { key: 'cdTurbulent', symbol: 'C_{D,turb}', label: 'Drag coefficient, turbulent', unit: '', min: 0.1, max: 0.5, step: 0.01, provenance: 'assumed', source: 'A seamed ball falls less far than a smooth sphere. 0.35 is a modelling choice.' },
  { key: 'swingGain', symbol: 'k_S', label: 'Swing gain', unit: '', min: 0, max: 0.4, step: 0.01, provenance: 'assumed', source: 'Sets the size of the side-force coefficient. Gives a largest coefficient of 0.2. Wind tunnels measure 0.25 to 0.35 for new balls; match tracking is mostly below 0.3 (Grimshaw et al. 2024).' },
  { key: 'liftSlope', symbol: 'k_L', label: 'Magnus lift slope', unit: '', min: 0, max: 1.2, step: 0.05, provenance: 'assumed', source: 'Generic sports-sphere value. Not measured for cricket balls here.' },
  { key: 'liftMax', symbol: 'C_{L,max}', label: 'Lift saturation', unit: '', min: 0.1, max: 0.6, step: 0.01, provenance: 'assumed', source: 'Stops lift growing without limit at high spin.' },
  { key: 'reSmooth', symbol: 'Re_{s}', label: 'Smooth-side transition Re', unit: '', min: 1.5e5, max: 3e5, step: 5e3, provenance: 'assumed', source: 'Placed so a new ball starts to reverse in the 90s of mph.' },
];
