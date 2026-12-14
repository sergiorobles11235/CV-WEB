import { tramo } from './recorrido';

const tau = Math.PI * 2;
const eccentricity = 0.53;

function solveKepler(meanAnomaly: number, e: number) {
  let angle = meanAnomaly;
  for (let i = 0; i < 7; i++)
    angle -= (angle - e * Math.sin(angle) - meanAnomaly) / (1 - e * Math.cos(angle));
  return angle;
}

export function crearOrbitas(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const cx = width / 2;
  const cy = height * 0.51;
  const a = width * 0.403;
  const b = a * Math.sqrt(1 - eccentricity ** 2);
  const stars = Array.from({ length: 175 }, (_, i) => ({
    x: ((i * 0.6180339) % 1) * width,
    y: ((i * 0.4142136) % 1) * height,
    alpha: 0.25 + ((i * 0.73205) % 1) * 0.65,
  }));
  const backdrop = ctx.createRadialGradient(cx, cy, 8, cx, cy, width * 0.64);
  backdrop.addColorStop(0, '#1a2347');
  backdrop.addColorStop(0.65, '#0b1632');
  backdrop.addColorStop(1, '#05091a');

  function ellipse(x: number, y: number, rx: number, ry: number, color: string) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function globe(x: number, y: number, radius: number, light: string, dark: string) {
    const lightX = x + Math.sign(cx - x) * radius * 0.54;
    const glow = ctx.createRadialGradient(lightX, y - radius * 0.36, 0, x, y, radius);
    glow.addColorStop(0, light);
    glow.addColorStop(0.76, dark);
    glow.addColorStop(1, '#0a1532');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fill();
  }

  function text(value: string, x: number, y: number, color: string) {
    ctx.font = '500 31px ui-monospace, monospace';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  return (p: number) => {
    const flatten = tramo(0.17, 0.36, p);
    const geometry = tramo(0.22, 0.39, p);
    const velocity = tramo(0.42, 0.51, p) * (1 - tramo(0.73, 0.83, p));
    const areas = tramo(0.72, 0.94, p);
    const tilt = 0.44 + 0.32 * flatten;
    const sunX = cx + a * eccentricity;
    const focusX = cx - a * eccentricity;
    const meanAnomaly = -3.3 + 2.15 * tramo(0, 0.49, p) + 2.25 * tramo(0.49, 0.76, p) + 1.1 * tramo(0.76, 1, p);
    const angle = solveKepler(meanAnomaly, eccentricity);
    const point = (e: number) => [cx + a * Math.cos(e), cy + b * tilt * Math.sin(e)] as const;
    const [x, y] = point(angle);
    ctx.globalAlpha = 1;
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#bfe3ff';
    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      ctx.globalAlpha = star.alpha * (i % 9 === 0 ? 0.87 : 0.45);
      const sx = (star.x + width - p * (i % 4) * 16) % width;
      ctx.fillRect(sx, star.y, i % 9 === 0 ? 2.8 : 1.65, i % 9 === 0 ? 2.8 : 1.65);
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    const other = 1 - 0.88 * geometry;
    ctx.globalAlpha = other;
    for (const [radius, phase, size, color] of [
      [84, 2.3, 10, '#ffc7a2'],
      [142, 4.9, 14, '#d89fa2'],
      [214, 5.7, 22, '#d2b7ff'],
    ] as const) {
      ellipse(sunX - radius * 0.22, cy, radius, radius * tilt * 0.68, '#6780a66b');
      const orbit = phase + p * 2.8;
      globe(sunX - radius * 0.22 + radius * Math.cos(orbit), cy + radius * tilt * 0.68 * Math.sin(orbit),
        size, color, '#694669');
    }
    ctx.globalAlpha = 1;
    ellipse(cx, cy, a, b * tilt, '#799ad5a8');
    ctx.save();
    ctx.globalAlpha = geometry * 0.82;
    ctx.strokeStyle = '#92abe5';
    ctx.setLineDash([7, 10]);
    ctx.beginPath();
    ctx.moveTo(cx - a, cy);
    ctx.lineTo(cx + a, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(focusX, cy, 6, 0, tau);
    ctx.fillStyle = '#aabfe9';
    ctx.fill();
    text('Foco', focusX - 29, cy + 43, '#afc4eb');
    ctx.restore();

    for (const [center, color, border] of [
      [0, '#ffb25566', '#ffc175'],
      [Math.PI, '#40d9f26b', '#80ecff'],
    ] as const) {
      if (areas <= 0) continue;
      ctx.save();
      ctx.globalAlpha = areas;
      ctx.beginPath();
      ctx.moveTo(sunX, cy);
      for (let i = 0; i <= 42; i++) {
        // Equal increments in mean anomaly are equal intervals of time.
        const angle = solveKepler(center + (i / 42 - 0.5) * 0.56, eccentricity);
        ctx.lineTo(...point(angle));
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 3;
      ctx.stroke();
      const [lx] = point(solveKepler(center, eccentricity));
      text('Δt', (lx + sunX) / 2 - 12, cy - 18, border);
      ctx.restore();
    }

    const corona = ctx.createRadialGradient(sunX, cy, 10, sunX, cy, 94);
    corona.addColorStop(0, '#fff5c2');
    corona.addColorStop(0.21, '#ffe099');
    corona.addColorStop(0.36, '#ff993c77');
    corona.addColorStop(1, '#ff8a2700');
    ctx.fillStyle = corona;
    ctx.fillRect(sunX - 94, cy - 94, 188, 188);
    ctx.fillStyle = '#fff3bc';
    ctx.beginPath();
    ctx.arc(sunX, cy, 23, 0, tau);
    ctx.fill();
    if (geometry > 0) {
      ctx.globalAlpha = geometry;
      text('Sol', sunX - 20, cy + 58, '#ffdc97');
      ctx.globalAlpha = 1;
    }

    if (velocity > 0) {
      ctx.save();
      ctx.globalAlpha = velocity;
      const factor = 0.22 / (1 - eccentricity * Math.cos(angle));
      const vx = -a * Math.sin(angle) * factor;
      const vy = b * tilt * Math.cos(angle) * factor;
      const heading = Math.atan2(vy, vx);
      ctx.translate(x, y);
      ctx.rotate(heading);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#93efff';
      const length = Math.hypot(vx, vy);
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(length, 0);
      ctx.lineTo(length - 13, -9);
      ctx.moveTo(length, 0);
      ctx.lineTo(length - 13, 9);
      ctx.stroke();
      ctx.restore();
    }
    globe(x, y, 18 - 3 * areas, '#bcfbff', '#278de1');
    ctx.beginPath();
    ctx.arc(x, y, 25, 0, tau);
    ctx.strokeStyle = '#76dcff80';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (areas > 0) {
      ctx.globalAlpha = areas;
      text('A₁ = A₂', cx - 58, height - 57, '#cff9ff');
      ctx.globalAlpha = 1;
    }
  };
}
