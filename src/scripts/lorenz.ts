import type { Punto3D } from './camara3d';

const SIGMA = 10;
const RHO = 28;
const BETA = 8 / 3;

function velocity([x, y, z]: Punto3D): Punto3D {
  return [SIGMA * (y - x), x * (RHO - z) - y, x * y - BETA * z];
}

function plus(point: Punto3D, slope: Punto3D, dt: number): Punto3D {
  return [point[0] + slope[0] * dt, point[1] + slope[1] * dt, point[2] + slope[2] * dt];
}

export function integrateLorenz(start: Punto3D, steps: number, dt: number) {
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
