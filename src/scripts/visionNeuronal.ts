import { limitar, tramo } from './recorrido';

const teal = '#64f5f7';
const lavender = '#bf9dff';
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

export function crearVisionNeuronal(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const input = surface(width, height);
  renderInput(input.getContext('2d')!);
  const { pixel, edges } = createLayers(input);
  const backdrop = ctx.createRadialGradient(width * 0.63, height * 0.42, 12, width / 2, height / 2, width * 0.65);
  backdrop.addColorStop(0, '#192755');
  backdrop.addColorStop(1, '#070c1e');

  function label(text: string, x: number, y: number, color = '#c8e1f5') {
    ctx.fillStyle = color;
    ctx.font = '500 30px ui-monospace, monospace';
    ctx.fillText(text, x, y);
  }

  function reveal(image: HTMLCanvasElement, p: number) {
    if (p <= 0) return;
    const x = p * width;
    const sourceWidth = image.width * p;
    ctx.drawImage(image, 0, 0, sourceWidth, image.height, 0, 0, x, height);
    if (p < 1) {
      ctx.fillStyle = teal;
      ctx.fillRect(x, 0, 2.5, height);
    }
  }

  function graph(signal: number) {
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    const grid = [4, 7, 6, 3].map((n, layer) => Array.from({ length: n }, (_, i) => {
      const y = height / 2 + (i - (n - 1) / 2) * 62;
      return { x: 150 + layer * 260, y };
    }));
    grid.slice(0, -1).forEach((nodes, j) => {
      const q = tramo(j - 0.27, j + 0.99, signal);
      for (const node of nodes) for (const end of grid[j + 1]) {
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = '#658ec754';
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.bezierCurveTo(node.x + 143, node.y, end.x - 143, end.y, end.x, end.y);
        ctx.stroke();
        if (q > 0 && q < 1) {
          const tail = Math.max(0, q - 0.21);
          ctx.lineWidth = 2;
          ctx.strokeStyle = j % 2 ? lavender : teal;
          ctx.globalAlpha *= 0.5;
          ctx.beginPath();
          ctx.moveTo(node.x + (end.x - node.x) * tail, node.y + (end.y - node.y) * tramo(0, 1, tail));
          ctx.lineTo(node.x + (end.x - node.x) * q, node.y + (end.y - node.y) * tramo(0, 1, q));
          ctx.stroke();
          ctx.globalAlpha *= 2;
        }
      }
    });
    grid.forEach((nodes, j) => {
      for (const { x, y } of nodes) {
        const power = 1 - limitar(Math.abs(j - signal) / 1.2);
        ctx.fillStyle = power > 0.4 ? (j % 2 ? lavender : teal) : '#477594';
        ctx.beginPath();
        ctx.arc(x, y, 6 + 6 * power, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const tiles = [pixel, edges];
    for (let i = 0; i < tiles.length; i++) {
      const x = 59 + i * 264;
      ctx.drawImage(tiles[i], x, 77, 148, 96);
      ctx.strokeStyle = '#6ad0e871';
      ctx.strokeRect(x, 77, 148, 96);
    }
    label('ENTRADA', 86, height - 74);
    label('FILTROS', 340, height - 74);
    label('RASGOS', 619, height - 74);
    label('SALIDA', 882, height - 74);
  }

  return (p: number) => {
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    const hit = tramo(0.72, 0.866, p);
    const features = tramo(0.46, 0.55, p) * (1 - tramo(0.70, 0.79, p));
    const edge = tramo(0.174, 0.39, p);
    const cells = tramo(0.08, 0.20, p);
    ctx.drawImage(input, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = cells;
    ctx.drawImage(pixel, 0, 0, width, height);
    ctx.globalAlpha = 1;
    reveal(edges, edge);
    if (features > 0) {
      ctx.globalAlpha = features;
      graph((p - 0.44) * 10.9);
      ctx.globalAlpha = 1;
    }
    if (hit > 0) {
      ctx.globalAlpha = hit;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(input, 0, 0);
      const x = width * 0.49 - 143;
      const y = height * 0.52 - 127;
      ctx.strokeStyle = teal;
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, 286, 254);
      ctx.fillStyle = '#0b2736';
      ctx.fillRect(x, y - 42, 106, 42);
      label('DRON', x + 13, y - 12, teal);
      ctx.globalAlpha = 1;
    }
  };
}
