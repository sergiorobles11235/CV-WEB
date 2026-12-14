import { camara3D, type Punto3D } from './camara3d';
import { limitar, tramo } from './recorrido';

const teal = '#64f5f7';
const columns = 64;
const rows = 42;

function surface(width: number, height: number) {
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  return layer;
}

function renderInput(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#1d3938');
  bg.addColorStop(0.5, '#496460');
  bg.addColorStop(1, '#283646');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  const noise = (i: number) => Math.abs(Math.sin(i * 91.7) * 1337) % 1;
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = i % 2 ? '#bff7bd16' : '#051a3025';
    ctx.fillRect(noise(i * 3) * width, noise(i * 3 + 1) * height, 2 + 16 * noise(i * 3 + 2), 3);
  }

  ctx.save();
  ctx.translate(width * 0.49, height * 0.52);
  ctx.rotate(-0.18);
  ctx.fillStyle = '#132b37';
  ctx.fillRect(-240, -173, 480, 346);
  const pad = ctx.createLinearGradient(-225, -155, 225, 160);
  pad.addColorStop(0, '#60737c');
  pad.addColorStop(1, '#3f545f');
  ctx.fillStyle = pad;
  ctx.fillRect(-224, -158, 448, 316);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#efc982aa';
  ctx.setLineDash([19, 13]);
  ctx.strokeRect(-202, -136, 404, 272);
  ctx.setLineDash([]);
  ctx.strokeStyle = '#dde4ce61';
  ctx.beginPath();
  ctx.arc(0, 0, 112, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.rotate(0.42);

  for (const [dx, dy] of [[-92, -72], [-92, 72], [92, -72], [92, 72]]) {
    ctx.lineWidth = 17;
    ctx.strokeStyle = '#172638';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(dx, dy);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#93bfd3';
    ctx.stroke();
    ctx.fillStyle = '#35495bea';
    ctx.beginPath();
    ctx.arc(dx, dy, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#bbd8e8';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(dx > 0 ? 0.7 : -0.45);
    ctx.fillStyle = '#e2edf9';
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const body = ctx.createLinearGradient(-42, -36, 44, 35);
  body.addColorStop(0, '#f4fbff');
  body.addColorStop(1, '#82a6ba');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(-47, -34, 94, 68, 23);
  ctx.fill();
  ctx.fillStyle = '#203e54';
  ctx.fillRect(7, -20, 31, 17);
  ctx.fillStyle = '#91fcf4';
  ctx.fillRect(28, 9, 12, 5);
  ctx.restore();
}

function createLayers(input: HTMLCanvasElement) {
  const pixel = surface(columns, rows);
  const sampler = pixel.getContext('2d', { willReadFrequently: true })!;
  sampler.drawImage(input, 0, 0, columns, rows);
  const sampled = sampler.getImageData(0, 0, columns, rows).data;
  const light = (x: number, y: number) => {
    const i = (y * columns + x) * 4;
    return sampled[i] * 0.2126 + sampled[i + 1] * 0.7152 + sampled[i + 2] * 0.0722;
  };
  const edges = surface(columns, rows);
  const buffer = edges.getContext('2d')!;
  const map = buffer.createImageData(columns, rows);
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < columns - 1; x++) {
      const gx = light(x + 1, y - 1) + 2 * light(x + 1, y) + light(x + 1, y + 1) -
        light(x - 1, y - 1) - 2 * light(x - 1, y) - light(x - 1, y + 1);
      const gy = light(x - 1, y + 1) + 2 * light(x, y + 1) + light(x + 1, y + 1) -
        light(x - 1, y - 1) - 2 * light(x, y - 1) - light(x + 1, y - 1);
      const mag = limitar(Math.hypot(gx, gy) / 360);
      const i = (y * columns + x) * 4;
      map.data.set([8 + 97 * mag, 20 + 224 * mag, 43 + 204 * mag, 255], i);
    }
  }
  buffer.fillStyle = '#08142b';
  buffer.fillRect(0, 0, columns, rows);
  const inset = buffer.createImageData(columns - 2, rows - 2);
  for (let y = 1; y < rows - 1; y++) {
    const start = (y * columns + 1) * 4;
    inset.data.set(map.data.subarray(start, start + (columns - 2) * 4), (y - 1) * (columns - 2) * 4);
  }
  buffer.putImageData(inset, 1, 1);
  return { pixel, edges };
}

function readPlane(image: HTMLCanvasElement) {
  return image.getContext('2d')!.getImageData(0, 0, image.width, image.height).data;
}

function pool(values: Float32Array, w: number, h: number) {
  const width = Math.ceil(w / 2);
  const height = Math.ceil(h / 2);
  const down = new Float32Array(width * height);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = Math.floor(y / 2) * width + Math.floor(x / 2);
      down[k] = Math.max(down[k], values[y * w + x]);
    }
  }
  return { values: down, width, height };
}

type Particle = { x: number; z: number; strength: number };
type Plane = {
  px: number;
  width: number;
  height: number;
  name: string;
  colors: Map<string, Particle[]>;
};

function plane(w: number, h: number, px: number, name: string, sample: (i: number) => [string, number]): Plane {
  const colors = new Map<string, Particle[]>();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [color, strength] = sample(y * w + x);
      if (strength <= 0) continue;
      const points = colors.get(color) ?? [];
      points.push({ x: (x + 0.5) / w * 2 - 1, z: 1 - (y + 0.5) / h * 2, strength });
      colors.set(color, points);
    }
  }
  return { px, width: w, height: h, name, colors };
}

export function crearVisionNeuronal(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const input = surface(width, height);
  renderInput(input.getContext('2d')!);
  const { pixel, edges } = createLayers(input);
  const data = readPlane(pixel);
  const edgeData = readPlane(edges);
  const energy = Float32Array.from({ length: columns * rows }, (_, i) => (edgeData[i * 4 + 1] - 20) / 224);
  const first = pool(energy, columns, rows);
  const second = pool(first.values, first.width, first.height);
  const groupedColor = (channel: number) => Math.min(255, Math.round(channel / 32) * 32);
  function activation(value: number, index: number, palette: string[]): [string, number] {
    if (value < 0.10 && index % 3 !== 0) return ['', 0];
    return [palette[Math.floor(limitar(value) * (palette.length - 1))], 0.15 + limitar(value) * 0.85];
  }
  const planes = [
    plane(columns, rows, 1.65, 'RGB', (i) => {
      const p = i * 4;
      return [`rgb(${groupedColor(data[p] + 16)} ${groupedColor(data[p + 1] + 32)} ${groupedColor(data[p + 2] + 49)})`, 0.9];
    }),
    plane(columns, rows, 2.2, 'SOBEL', (i) => activation(energy[i], i, ['#243762', '#428bb2', '#70def0', '#caffff'])),
    plane(first.width, first.height, 3.1, 'MÁX 2×2', (i) => activation(first.values[i], i, ['#33244a', '#8967ba', '#c58fff', '#f1d9ff'])),
    plane(second.width, second.height, 4.4, 'MÁX 2×2', (i) => activation(second.values[i], i, ['#36264d', '#ab63a9', '#fbadcf', '#ffe8ef'])),
  ];
  const background = ctx.createRadialGradient(width / 2, height / 2, 30, width / 2, height / 2, width * 0.61);
  background.addColorStop(0, '#202e55');
  background.addColorStop(1, '#050b22');

  function text(value: string, x: number, y: number, fill = '#d5edff') {
    ctx.fillStyle = fill;
    ctx.font = '500 34px ui-monospace, monospace';
    ctx.fillText(value, x, y);
  }

  return (p: number) => {
    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    const spread = tramo(0.087, 0.54, p) * (1 - tramo(0.75, 0.96, p));
    const yaw = -0.08 - 0.98 * spread;
    const pitch = 0.09 + spread * 0.32;
    const output = tramo(0.77, 0.94, p);
    const dissolve = tramo(0.03, 0.20, p) * (1 - output);
    const project = camara3D(yaw, pitch, 830, 1050, width / 2, height * 0.49);

    function polygon(vertices: Punto3D[], fill: string, stroke: string) {
      ctx.beginPath();
      vertices.forEach(([x, y, z], i) => {
        const q = project(x, y, z);
        if (i) ctx.lineTo(q.x, q.y);
        else ctx.moveTo(q.x, q.y);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    if (dissolve < 1) {
      ctx.globalAlpha = 1 - dissolve;
      ctx.drawImage(input, 0, 0);
    }
    const thresholds = [[0.02, 0.17], [0.18, 0.37], [0.42, 0.56], [0.51, 0.66]];
    for (let i = planes.length - 1; i >= 0; i--) {
      const [start, end] = thresholds[i];
      const visible = tramo(start, end, p) * (1 - output);
      if (visible < 0.01) continue;
      const item = planes[i];
      const spacing = 15 + spread * 162;
      const y = (1.25 - i) * spacing;
      const scale = 1 - 0.15 * i;
      const w = 278 * scale;
      const h = 179 * scale;
      ctx.globalAlpha = visible * 0.8;
      polygon([[-w, y, h], [w, y, h], [w, y, -h], [-w, y, -h]], '#0a163e9c', '#80c7f5b0');
      for (const [color, points] of item.colors) {
        ctx.fillStyle = color;
        for (const dot of points) {
          const q = project(dot.x * w, y, dot.z * h + (dot.strength - .45) * spread * 12);
          const radius = (item.px + 2.6 * dot.strength) * q.scale;
          ctx.globalAlpha = visible * (0.28 + dot.strength * 0.72);
          ctx.fillRect(q.x - radius / 2, q.y - radius / 2, radius, radius);
        }
      }
      const origin = project(-w, y, -h);
      if (visible > 0.6 && spread > 0.38) {
        ctx.globalAlpha = 0.96 * visible;
        text(String(i + 1), origin.x - 8, origin.y + 29, i % 2 ? '#ffcaff' : teal);
      }
    }
    if (p > 0.23 && output < 0.85) {
      const index = p < 0.49 ? 1 : p < 0.61 ? 2 : 3;
      const map = planes[index];
      ctx.globalAlpha = 1 - output;
      ctx.fillStyle = '#08152ad9';
      ctx.fillRect(0, height - 73, width, 73);
      text(`${map.name} · ${map.width} × ${map.height}`, 42, height - 26);
    }
    if (output > 0) {
      ctx.globalAlpha = output;
      const x = width * 0.49 - 143;
      const y = height * 0.52 - 127;
      ctx.strokeStyle = teal;
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, 286, 254);
      ctx.fillStyle = '#0b2736';
      ctx.fillRect(x, y - 48, 123, 48);
      text('DRON', x + 15, y - 12, teal);
    }
    ctx.globalAlpha = 1;
  };
}
