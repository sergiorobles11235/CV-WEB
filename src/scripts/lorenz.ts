import type { Punto3D } from './camara3d';
import { tramo } from './recorrido';

export const SIGMA = 10;
export const RHO = 28;
export const BETA = 8 / 3;
export const DT = 0.005;
export const STEPS = 7200;
export const START_A: Punto3D = [1, 1, 1];
export const DEFAULT_GAP = 0.001;

function velocity([x, y, z]: Punto3D): Punto3D {
  return [SIGMA * (y - x), x * (RHO - z) - y, x * y - BETA * z];
}

function plus(point: Punto3D, slope: Punto3D, dt: number): Punto3D {
  return [point[0] + slope[0] * dt, point[1] + slope[1] * dt, point[2] + slope[2] * dt];
}

export function integrateLorenz(start: Punto3D, steps: number, dt = DT) {
  const history: Punto3D[] = [start];
  for (let step = 0; step < steps; step++) {
    const p = history[step];
    const k1 = velocity(p);
    const k2 = velocity(plus(p, k1, dt / 2));
    const k3 = velocity(plus(p, k2, dt / 2));
    const k4 = velocity(plus(p, k3, dt));
    const slope: Punto3D = [
      (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6,
      (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6,
      (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]) / 6,
    ];
    history.push(plus(p, slope, dt));
  }
  return history;
}

export function lorenzStep(progress: number) {
  return Math.min(STEPS, Math.round(
    760 * tramo(0, 0.25, progress) +
    2660 * tramo(0.2, 0.63, progress) +
    3780 * tramo(0.57, 1, progress),
  ));
}
