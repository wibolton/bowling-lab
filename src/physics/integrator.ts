export type Derivative = (state: number[], t: number) => number[];

/** One classical fourth-order Runge-Kutta step. */
export function rk4Step(f: Derivative, y: number[], t: number, dt: number): number[] {
  const add = (a: number[], b: number[], k: number) => a.map((v, i) => v + k * b[i]);
  const k1 = f(y, t);
  const k2 = f(add(y, k1, dt / 2), t + dt / 2);
  const k3 = f(add(y, k2, dt / 2), t + dt / 2);
  const k4 = f(add(y, k3, dt), t + dt);
  return y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
