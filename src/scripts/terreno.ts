import { limitar, tramo } from './recorrido';

// A single, deterministic synthetic terrain. Every pass uses the same coordinates.
type RGB = [number, number, number];
const surface: RGB[] = [
  [119, 136, 86],
  [84, 90, 93],
  [212, 204, 188],
  [63, 109, 74],
];
const semantic: RGB[] = [
  [38, 174, 166],
  [31, 50, 84],
  [252, 150, 63],
  [122, 87, 217],
];
const depth: RGB[] = [
  [14, 27, 95],
  [43, 94, 214],
  [34, 203, 217],
  [255, 218, 65],
  [255, 102, 55],
];

function buildTerrain(w: number, h: number) {
  let seed = 713;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const heights = new Float32Array(w * h),
    tones = new Float32Array(w * h),
    kinds = new Uint8Array(w * h);
  const noise = Float32Array.from({ length: 256 * 256 }, random);
  function grain(x: number, y: number) {
    const a = Math.floor(x),
      b = Math.floor(y);
    const i = (b * 256 + a) & 65535;
    return (
      ((1 - x + a) * noise[i] + (x - a) * noise[(i + 1) & 65535]) * (1 - y + b) +
      ((1 - x + a) * noise[(i + 256) & 65535] + (x - a) * noise[(i + 257) & 65535]) * (y - b)
    );
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const m = grain(x / 77, y / 77),
        n = grain(x / 21, y / 21);
      const road1 = Math.abs(x - 134 - y * 0.218);
      const road2 = Math.abs(y - 595 + x * 0.16);
      const d = Math.min(road1, road2);
      heights[i] = 8 + 6 * m + 2 * n;
      tones[i] =
        0.64 +
        0.46 * m +
        0.14 * n +
        random() * 0.15 +
        0.06 * Math.sin(x * 0.09 + y * 0.01) +
        0.1 * grain(x / 4, y / 4);
      if (d < 41) {
        kinds[i] = 1;
        heights[i] = 10;
        tones[i] = 0.85 + 0.14 * random() + 0.07 * n;
        if (
          d > 36 ||
          Math.abs(d - 32) < 1.4 ||
          (d < 1.7 && (road1 < road2 ? y : x) % 30 < 15 && Math.max(road1, road2) > 40)
        )
          tones[i] = 2.1;
      }
    }
  // Roof pitches, seams and skylights.
  for (const [cx, cy, bw, bh, z, angle] of [
    [418, 72, 204, 128, 103, -0.18],
    [820, 130, 190, 160, 127, 0.18],
    [961, 305, 94, 115, 69, 0.18],
    [81, 278, 115, 152, 64, -0.18],
    [410, 640, 166, 126, 94, -0.14],
    [790, 583, 248, 109, 102, -0.16],
  ]) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    for (let y = Math.max(0, cy - bh); y < Math.min(h, cy + bh); y++)
      for (let x = Math.max(0, cx - bw); x < Math.min(w, cx + bw); x++) {
        const u = (x - cx) * c + (y - cy) * s,
          v = (y - cy) * c - (x - cx) * s;
        if (Math.abs(u) >= bw / 2 || Math.abs(v) >= bh / 2) continue;
        const i = y * w + x;
        heights[i] = z + Math.min(bw / 2 - Math.abs(u), bh / 2 - Math.abs(v)) * 0.42;
        kinds[i] = 2;
        tones[i] =
          (0.96 + random() * 0.1) * (v < 0 ? 1.05 : 0.74) * (Math.abs(u) % 8 < 1.5 ? 0.83 : 1);
        if (Math.abs(v + 25) < 12 && Math.abs(u) < bw * 0.34)
          tones[i] = Math.abs(u) % 20 < 2 ? 1.01 : 0.41;
        if (Math.abs(v) < 1.5) tones[i] = 1.2;
      }
  }
  // Canopies, with a clearing centred on the aerial frame.
  for (let j = 0; j < 790; j++) {
    const cx = Math.floor(random() * w),
      cy = Math.floor(random() * h);
    if (
      kinds[cx + cy * w] === 1 ||
      kinds[cx + cy * w] === 2 ||
      Math.hypot(cx - w / 2, (cy - h / 2) * 1.15) < 175
    )
      continue;
    const r = Math.floor(11 + random() * 31),
      variation = 0.7 + random() * 0.47;
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const i = (cy + y) * w + cx + x;
        if (cx + x < 0 || cy + y < 0 || cx + x >= w || cy + y >= h || kinds[i] === 2) continue;
        const f = grain((cx + x) / 7, (cy + y) / 7);
        const q = r * r * (0.74 + 0.35 * f) - x * x - y * y;
        if (q < 0) continue;
        const z = 15 + Math.sqrt(q) * 1.52 + f * 10 + random() * 4;
        if (z > heights[i]) {
          heights[i] = z;
          kinds[i] = 3;
          tones[i] =
            variation *
            (0.36 + 0.49 * f + 0.39 * random() + (0.29 * Math.sqrt(q)) / r - ((x + y) / r) * 0.29);
        }
      }
  }
  const images = Array.from({ length: 4 }, () => new ImageData(w, h));
  const points: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        k = kinds[i],
        z = heights[i],
        t = limitar(z / 160) * 3.99;
      const low = Math.floor(t);
      let shade = tones[i];
      for (let j = 2; j < 61 && j < x && j < y; j += 5) {
        if (heights[i - j * (w + 1)] > z + j * 1.6 + 1) {
          shade *= 0.51;
          break;
        }
      }
      const dx = x - w / 2,
        dy = y - h / 2;
      const vignette = 1 - 0.28 * ((dx / w) ** 2 + (dy / h) ** 2);
      for (let c = 0; c < 3; c++) {
        const rgb = surface[k][c] * shade * vignette;
        const channel = i * 4 + c;
        images[0].data[channel] = rgb;
        images[1].data[channel] = depth[low][c] * (1 - t + low) + depth[low + 1][c] * (t - low);
        images[2].data[channel] = semantic[k][c] * (0.82 + 0.18 * shade);
        images[3].data[channel] = rgb * 0.48 + (k === 0 ? [10, 94, 88][c] : [145, 27, 39][c]);
      }
      for (const layer of images) layer.data[i * 4 + 3] = 255;
      if (!(x % 4 || y % 4)) points.push(dx, dy, z, i * 4);
    }
  const layers = images.map((image) => {
    const layer = document.createElement('canvas');
    layer.width = w;
    layer.height = h;
    layer.getContext('2d')!.putImageData(image, 0, 0);
    return layer;
  });
  return { layers, points: new Float32Array(points), depthPixels: images[1].data };
}

export function createFilm(ctx: CanvasRenderingContext2D) {
  const { width: w, height: h } = ctx.canvas;
  const { layers, points, depthPixels } = buildTerrain(w, h);
  const buffer = ctx.createImageData(w, h);
  const pixels = new Uint32Array(buffer.data.buffer);
  const background = new Uint8ClampedArray([5, 14, 35, 255]);
  const ink = new Uint32Array(background.buffer)[0];
  const pointColors = new Uint32Array(points.length / 4);
  const color = new Uint8ClampedArray(4);
  const word = new Uint32Array(color.buffer);
  for (let i = 0; i < points.length; i += 4) {
    const offset = points[i + 3];
    color[0] = depthPixels[offset] + 12;
    color[1] = depthPixels[offset + 1] + 55;
    color[2] = depthPixels[offset + 2] + 42;
    color[3] = 255;
    pointColors[i / 4] = word[0];
  }
  function project(p: number, tilt: number) {
    pixels.fill(ink);
    const yaw = (p - 0.426) * 5.4 * tilt;
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      pitch = tilt * 1.04;
    const sp = Math.sin(pitch),
      cp = Math.cos(pitch);
    for (let i = 0; i < points.length; i += 4) {
      const a = c * points[i] - s * points[i + 1];
      const b = s * points[i] + c * points[i + 1];
      const z = points[i + 2] - 10;
      const scale = ((1 - 0.34 * tilt) * 1700) / (1700 - b * sp - z * (1 - cp));
      const x = Math.round(w / 2 + a * scale),
        y = Math.round(h / 2 + tilt * 41 + (b * cp - z * sp) * scale);
      if (x < 0 || y < 0 || x >= w - 2 || y >= h - 2) continue;
      const j = y * w + x,
        tone = pointColors[i / 4];
      pixels[j] = pixels[j + 1] = pixels[j + w] = pixels[j + w + 1] = tone;
      if (tilt < 0.33) {
        pixels[j + 2] =
          pixels[j + w + 2] =
          pixels[j + w * 2] =
          pixels[j + w * 2 + 1] =
          pixels[j + w * 2 + 2] =
            tone;
      }
    }
    ctx.putImageData(buffer, 0, 0);
  }
  return (p: number) => {
    const sweep = tramo(0.092, 0.255, p);
    const turn = tramo(0.29, 0.414, p) - tramo(0.441, 0.544, p);
    const cloud = tramo(0.29, 0.35, p) - tramo(0.49, 0.544, p);
    const segmentation = tramo(0.48, 0.586, p);
    const evaluation = tramo(0.63, 0.722, p);
    const final = tramo(0.808, 0.898, p);
    const scale = 1 + 0.28 * (1 - tramo(0, 0.27, p)) + 0.56 * tramo(0.8, 1, p);
    if (cloud > 0) project(p, turn);
    if (cloud < 1) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(scale, scale);
      ctx.rotate(-0.115 * (1 - tramo(0, 0.2, p)) + 0.042 * final);
      ctx.translate(-w / 2, -h / 2);
      ctx.globalAlpha = 1 - cloud;
      ctx.drawImage(layers[sweep === 1 ? 1 : 0], 0, 0);
      if (sweep > 0 && sweep < 1) {
        const x = sweep * w;
        ctx.drawImage(layers[1], 0, 0, x, h, 0, 0, x, h);
        ctx.shadowColor = '#67f6ff';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#e5ffff';
        ctx.fillRect(x - 1.5, 0, 3, h);
        ctx.shadowBlur = 0;
      }
      if (segmentation > 0) {
        ctx.globalAlpha = (1 - cloud) * segmentation;
        ctx.drawImage(layers[2], 0, 0);
      }
      if (evaluation > 0) {
        ctx.globalAlpha = evaluation;
        ctx.drawImage(layers[3], 0, 0);
      }
      if (final > 0) {
        ctx.globalAlpha = final;
        ctx.drawImage(layers[0], 0, 0);
        const radius = 54 + final * 24;
        ctx.translate(w / 2, h / 2);
        ctx.strokeStyle = '#c4fff1';
        ctx.lineWidth = 2.4;
        ctx.shadowColor = '#0ff9dc';
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(2,248,206,.23)';
        ctx.fill();
        ctx.setLineDash([3, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, radius + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 4;
        for (let j = 0; j < 4; j++) {
          ctx.beginPath();
          ctx.moveTo(0, radius - 10);
          ctx.lineTo(0, radius + 17);
          ctx.stroke();
          ctx.rotate(Math.PI / 2);
        }
      }
      ctx.restore();
    }
  };
}
