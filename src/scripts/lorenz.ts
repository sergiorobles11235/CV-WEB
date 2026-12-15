import { camara3D, type Punto3D } from './camara3d';
import { tramo } from './recorrido';

export const SIGMA = 10;
export const RHO = 28;
export const BETA = 8 / 3;
export const DT = 0.005;
const STEPS = 7200;
const START_A: Punto3D = [1, 1, 1];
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

export function crearLorenz(ctx: CanvasRenderingContext2D, scene: HTMLElement) {
  const a = integrateLorenz(START_A, STEPS);
  let gap = DEFAULT_GAP;
  let b = integrateLorenz([1 + gap, 1, 1], STEPS);
  const extras = Array.from({ length: 5 }, (_, i) =>
    integrateLorenz([1 + 0.014 * (i + 1), 1 + 0.018 * i, 1], STEPS),
  );
  const { width, height } = ctx.canvas;
  const backdrop = ctx.createRadialGradient(width * 0.45, height * 0.47, 10, width / 2, height / 2, width * 0.62);
  backdrop.addColorStop(0, '#1d2650');
  backdrop.addColorStop(0.48, '#101b3b');
  backdrop.addColorStop(1, '#060b20');
  const time = scene.querySelector<HTMLElement>('[data-lorenz-time]');
  const separation = scene.querySelector<HTMLElement>('[data-lorenz-gap]');
  const coords = scene.querySelector<HTMLElement>('[data-lorenz-position]');
  let lastSample = -1;
  const format = (n: number) => n.toFixed(2);

  return (p: number, initialGap = DEFAULT_GAP, orbitTurn = 0) => {
    if (gap !== initialGap) {
      gap = initialGap;
      b = integrateLorenz([1 + gap, 1, 1], STEPS);
      lastSample = -1;
    }
    const step = Math.min(STEPS, Math.round(760 * tramo(0, 0.25, p) +
      2660 * tramo(0.2, 0.63, p) + 3780 * tramo(0.57, 1, p)));
    const yaw = orbitTurn + 0.28 - 1.25 * tramo(0.11, 0.69, p) + 1.05 * tramo(0.69, 1, p);
    const pitch = 0.18 + 0.25 * tramo(0.27, 0.68, p) - 0.33 * tramo(0.72, 1, p);
    const project = camara3D(yaw, pitch, 92, width * 1.085, width / 2, height * 0.48);
    const plot = ([x, y, z]: Punto3D) => project(x, y, z - 24);
    const currentA = a[step];
    const currentB = b[step];
    ctx.globalAlpha = 1;
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);

    function line(start: Punto3D, end: Punto3D, color: string) {
      const u = plot(start);
      const v = plot(end);
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(u.x, u.y);
      ctx.lineTo(v.x, v.y);
      ctx.stroke();
    }

    ctx.lineWidth = 1;
    for (let i = -30; i <= 30; i += 10) {
      line([i, -30, 0], [i, 30, 0], '#87a7e137');
      line([-30, i, 0], [30, i, 0], '#87a7e137');
    }
    ctx.font = '500 28px ui-monospace, monospace';
    for (const [label, end] of [
      ['x', [31, 0, 0]], ['y', [0, 31, 0]], ['z', [0, 0, 49]],
    ] as const) {
      line([0, 0, 0], end, '#99c0f780');
      const tick = plot(end);
      ctx.fillStyle = '#c6def5';
      ctx.fillText(label, tick.x + 9, tick.y + 3);
    }

    function particles(history: Punto3D[], color: string, interval: number, alpha: number, start = 0) {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      for (let i = start; i <= step; i += interval) {
        const dot = plot(history[i]);
        const size = Math.max(1.8, dot.scale * 0.34);
        ctx.fillRect(dot.x - size / 2, dot.y - size / 2, size, size);
      }
    }

    const cloudAlpha = 0.27 * tramo(0.12, 0.42, p);
    if (cloudAlpha) {
      for (let i = 0; i < extras.length; i++) {
        particles(extras[i], i % 2 ? '#a575ff' : '#5e83ff', 12, cloudAlpha);
      }
    }
    for (const [history, color, head] of [
      [a, '#75f4ff', currentA], [b, '#ffb16c', currentB],
    ] as const) {
      particles(history, color, 6, 0.78);
      particles(history, color, 2, 0.83, Math.max(0, step - 150));
      ctx.globalAlpha = 1;
      const dot = plot(head);
      const radius = dot.scale * 0.54;
      const halo = ctx.createRadialGradient(dot.x, dot.y, 0, dot.x, dot.y, radius * 3.7);
      halo.addColorStop(0, color + 'c0');
      halo.addColorStop(1, color + '00');
      ctx.fillStyle = halo;
      ctx.fillRect(dot.x - radius * 3.7, dot.y - radius * 3.7, radius * 7.4, radius * 7.4);
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (step !== lastSample) {
      lastSample = step;
      if (time) time.textContent = format(step * DT);
      if (separation) separation.textContent = Math.hypot(
        currentA[0] - currentB[0], currentA[1] - currentB[1], currentA[2] - currentB[2],
      ).toPrecision(3);
      if (coords) coords.textContent = currentA.map(format).join(' · ');
    }
  };
}
