import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DataTexture, FloatType, Group, LineBasicMaterial,
  LineSegments, NormalBlending, PerspectiveCamera, Points, RGBAFormat, Scene, ShaderMaterial,
  Vector3, WebGLRenderer,
} from 'three';
import { integrateLorenz } from './lorenz';

const TRAJECTORIES = 6;
const SAMPLES = 4096;
const ROW_WIDTH = 1024;
const SKIP = 480;

export interface FondoFrame {
  blend: Vector3;
  time: number;
  yaw: number;
  pitch: number;
  x: number;
  y: number;
  span: number;
  opacity: number;
  day: boolean;
}

// The silhouette and fissures determine the thickness and density of the cortex.
function cortex(model: SVGElement) {
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = 600;
  maskCanvas.height = 480;
  const ctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No se pudo cargar la silueta del cerebro');

  const paths = [...model.querySelectorAll('path')].map((p) => new Path2D(p.getAttribute('d')!));
  ctx.fillStyle = 'white';
  paths.slice(0, -1).forEach((path) => ctx.fill(path));
  const mask = ctx.getImageData(0, 0, 600, 480).data;
  ctx.lineJoin = ctx.lineCap = 'round';
  for (let r = 22; r > 0; r--) {
    ctx.lineWidth = r * 2;
    ctx.strokeStyle = 'rgb(' + [r * 11, r * 11, r * 11].join(',') + ')';
    paths.forEach((path) => ctx.stroke(path));
  }
  const relief = ctx.getImageData(0, 0, 600, 480).data;
  return (x: number, y: number) => {
    const i = (Math.floor(x) + Math.floor(y) * 600) * 4;
    return mask[i + 3] ? relief[i] / 255 : -1;
  };
}

function buildGeometry(model: SVGElement, count: number) {
  const field = cortex(model);
  const brain = new Float32Array(count * 3);
  const layers = new Float32Array(count * 3);
  const terrain = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const nodes: number[][] = [];
  const { sin, cos, random, sqrt } = Math;

  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let d = -1;
    do {
      x = 45 + random() * 520;
      y = 35 + random() * 420;
      d = field(x, y);
    } while (d < 0);

    const t = x - 300;
    const v = y - 221;
    const a = t + 4 * sin(y * .082 + x * .04) + 1.5 * sin(y * .22);
    const b = 242 - y + 5 * sin(x * .066 - y * .056) + 2 * sin(x * .172 + y * .067);
    const depth = sqrt(Math.max(0, 1 - t * t / 72000 - v * v / 43200));
    const z = (random() < .18 ? -1 : 1) * (depth * 115 + sqrt(d) * 36 + random() * 9);
    const haze = random() < .08;
    const jitter = haze ? random() ** 3 * 180 : 0;
    const point = [
      a + jitter * (random() - .5),
      b + jitter * (random() - .5),
      z + jitter * (random() - .5),
    ];
    const strength = haze ? .24 : .12 + Math.exp(-d * 13) * .82 + .72 * Math.exp(-(((d - .44) * 3.8) ** 2));
    brain.set(point, i * 3);
    seed.set([random(), strength, random(), random()], i * 4);
    if (i < 240 && z > 0) nodes.push(point);

    const layer = Math.floor(random() * 5);
    const u = (random() - .5) * 2;
    const w = (random() - .5) * 2;
    const outline = Math.abs(u) > .94 || Math.abs(w) > .94;
    const fold = sin(u * 6 + layer * .4) * cos(w * 5 - layer * .9);
    layers.set([
      (layer - 2) * 82 + u * 55 + w * 37,
      w * 133 + (layer - 2) * 17,
      u * 142 + (outline ? 0 : fold * 15),
    ], i * 3);

    const h = random() * 2 - 1;
    const k = random() * 2 - 1;
    const altitude = sin(6 * h + cos(k * 4)) * 30 + cos(5 * k + h) * 24 +
      105 * Math.exp(-5 * (h * h + k * k)) + sin(18 * k + 8 * h) * 6;
    terrain.set([h * 249, altitude - k * 104 - 43, k * 180], i * 3);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(brain, 3));
  geometry.setAttribute('layers', new BufferAttribute(layers, 3));
  geometry.setAttribute('terrain', new BufferAttribute(terrain, 3));
  geometry.setAttribute('seed', new BufferAttribute(seed, 4));

  const links: number[] = [];
  for (const [i, a] of nodes.entries()) {
    for (const b of nodes.slice(i + 1)) {
      if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 54) links.push(...a, ...b);
    }
  }
  const wires = new BufferGeometry();
  wires.setAttribute('position', new BufferAttribute(new Float32Array(links), 3));
  return { geometry, wires };
}

function sampleLorenz() {
  const texels = new Float32Array(TRAJECTORIES * SAMPLES * 4);
  for (let track = 0; track < TRAJECTORIES; track++) {
    const history = integrateLorenz([1 + track * .004, 1 - track * .003, 1], SKIP + SAMPLES - 1, .009);
    for (let i = 0; i < SAMPLES; i++) {
      const [x, y, z] = history[SKIP + i];
      const offset = (track * SAMPLES + i) * 4;
      texels[offset] = x * 11.2;
      texels[offset + 1] = (z - 25) * 10.5;
      texels[offset + 2] = -y * 5.6;
    }
  }
  const texture = new DataTexture(texels, ROW_WIDTH, texels.length / (4 * ROW_WIDTH), RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
}

const vertexShader = [
  '#define LORENZ_SAMPLES ' + SAMPLES + '.0',
  '#define LORENZ_TRACKS ' + TRAJECTORIES + '.0',
  '#define LORENZ_WIDTH ' + ROW_WIDTH + '.0',
].join('\n') + '\n' + `
attribute vec3 layers, terrain;
attribute vec4 seed;
uniform sampler2D trajectories;
uniform vec3 sceneBlend;
uniform float time, size, day, opacity;
varying vec3 tint;
varying float energy, star;

vec3 stateAt(float stepIndex) {
  vec2 uv = vec2(mod(stepIndex, LORENZ_WIDTH), floor(stepIndex / LORENZ_WIDTH)) + 0.5;
  uv /= vec2(LORENZ_WIDTH, LORENZ_SAMPLES * LORENZ_TRACKS / LORENZ_WIDTH);
  return texture2D(trajectories, uv).xyz;
}

void main() {
  float track = min(LORENZ_TRACKS - 1.0, floor(seed.w * LORENZ_TRACKS));
  float cursor = fract(seed.z + time * 0.032 + track * 0.113);
  float sampleIndex = cursor * (LORENZ_SAMPLES - 1.0);
  float stepIndex = track * LORENZ_SAMPLES + floor(sampleIndex);
  float nextIndex = min((track + 1.0) * LORENZ_SAMPLES - 1.0, stepIndex + 1.0);
  vec3 lorenz = mix(stateAt(stepIndex), stateAt(nextIndex), fract(sampleIndex));
  float edgeOrbit = 1.0 - smoothstep(0.3, 0.74, sceneBlend.x);
  lorenz = lorenz * mix(1.0, 0.78, edgeOrbit) + edgeOrbit * vec3(-126.0, -86.0, 87.0);
  float start = seed.x > 0.84 ? -0.34 : 0.17 + seed.z * 0.33;
  float breathe = edgeOrbit * 0.10 * sin(time * 0.47 - seed.w * 1.9);
  float forming = smoothstep(start, start + 0.49, sceneBlend.x + breathe);
  vec3 p = mix(position, lorenz, forming);
  p = mix(p, layers + vec3(0.0, sin(time * 0.78 + layers.x * 0.018) * 8.0, 0.0), sceneBlend.y);
  p = mix(p, terrain + vec3(0.0, sin(terrain.x * 0.022 + time + terrain.z * 0.016) * 12.0, 0.0), sceneBlend.z);

  float flow = forming * (1.0 - sceneBlend.y) * (1.0 - sceneBlend.z);
  float wave = sin(time * 1.05 + length(p) * 0.034 + seed.w * 0.6);
  p *= 1.0 + (1.0 - flow) * 0.014 * wave;
  vec3 drift = vec3(sin(seed.x * 455.0), cos(seed.x * 376.0), sin(seed.w * 34.0));
  p += drift * 70.0 * (forming * (1.0 - forming) + sceneBlend.y * (1.0 - sceneBlend.y));
  p += drift * (seed.x > 0.90 ? 1.1 : 0.23) * flow;

  float resetFade = smoothstep(0.0, 0.018, cursor) * (1.0 - smoothstep(0.982, 1.0, cursor));
  vec4 eye = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * eye;
  float gradient = smoothstep(-215.0, 200.0, p.x * 0.77 - p.y * 0.67 + wave * 32.0);
  float warm = mix(smoothstep(0.48, 1.0, gradient), step(3.5, track) * 0.92, flow);
  vec3 night = mix(mix(vec3(0.25, 0.98, 0.65), vec3(0.11, 0.67, 0.46), gradient),
    vec3(1.0, 0.78, 0.47), warm);
  night = mix(night, vec3(1.0, 0.88, 0.53), edgeOrbit * flow * 0.50);
  vec3 light = mix(mix(vec3(0.025, 0.30, 0.16), vec3(0.14, 0.48, 0.32), gradient),
    vec3(0.52, 0.31, 0.08), warm);
  tint = mix(night, light, day);
  star = step(0.99, seed.x);
  float front = smoothstep(-135.0, 125.0, p.z);
  float shimmer = pow(max(0.0, sin(p.x * 0.022 - p.y * 0.019 - time * 1.8)), 16.0);
  float intensity = mix(0.09 + 0.65 * seed.y, 0.21 + 0.27 * seed.w, flow);
  energy = opacity * intensity * (0.52 + front * 0.48) * (0.8 + 0.59 * shimmer);
  energy *= mix(1.0, resetFade, flow) * (1.0 + edgeOrbit * flow * 0.62);
  gl_PointSize = clamp(size * (1.05 + 1.5 * seed.x + star * 7.5) * 1060.0 / -eye.z, 1.0, 12.0);
}`;

const fragmentShader = `
uniform float day;
varying vec3 tint;
varying float energy, star;

void main() {
  float radius = length(gl_PointCoord - 0.5) * 2.0;
  if (radius > 1.0) discard;
  float falloff = 1.0 - smoothstep(0.09, 1.0, radius);
  float spark = exp(-radius * 4.8) * 0.7 + 1.0 - smoothstep(0.03, 0.40, radius);
  float alpha = mix(falloff, spark * 2.1, star) * energy;
  vec3 color = mix(tint, vec3(0.93, 1.0, 0.95), star * (1.0 - day) * (1.0 - smoothstep(0.0, 0.46, radius)));
  gl_FragColor = vec4(color, min(1.0, alpha));
}`;

export function createFondo3D(canvas: HTMLCanvasElement, model: SVGElement) {
  const compact = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5), (pointer: coarse)').matches;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  renderer.debug.onShaderError = (gl, program) => {
    throw new Error(gl.getProgramInfoLog(program) || 'No se pudo compilar la escena 3D');
  };
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 10, 5600);
  const group = new Group();
  const { geometry, wires } = buildGeometry(model, compact ? 24000 : 62000);
  const trajectories = sampleLorenz();
  const uniforms = {
    trajectories: { value: trajectories },
    sceneBlend: { value: new Vector3() },
    time: { value: 0 },
    size: { value: 1 },
    day: { value: 0 },
    opacity: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const wireMaterial = new LineBasicMaterial({ transparent: true, depthWrite: false });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  group.add(points, new LineSegments(wires, wireMaterial));
  scene.add(group);

  let width = 1;
  let height = 1;
  let day: boolean | undefined;

  function resize(w: number, h: number) {
    width = Math.max(1, Math.round(w));
    height = Math.max(1, Math.round(h));
    const ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.22 : 1.5);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    uniforms.size.value = ratio * (compact ? 1.03 : Math.max(.78, height / 810));
  }

  function draw(frame: FondoFrame) {
    if (day !== frame.day) {
      day = frame.day;
      material.blending = day ? NormalBlending : AdditiveBlending;
      wireMaterial.color.set(day ? '#28604b' : '#a8f5bc');
      uniforms.day.value = day ? 1 : 0;
    }
    uniforms.sceneBlend.value.copy(frame.blend);
    uniforms.time.value = frame.time;
    uniforms.opacity.value = frame.opacity;
    wireMaterial.opacity = .16 * (1 - frame.blend.x) ** 2 * frame.opacity;

    group.rotation.set(
      frame.pitch + Math.sin(frame.time * .39) * .13 - frame.blend.z * .23,
      frame.yaw - frame.blend.x * .16 + Math.sin(frame.time * .30) * (.15 + frame.blend.x * .12),
      Math.sin(frame.time * .29) * (.025 + frame.blend.x * .027),
    );
    const focal = height / (2 * Math.tan(Math.PI * camera.fov / 360));
    camera.position.z = Math.min(4700, 480 * focal / frame.span);
    camera.setViewOffset(width, height, (.5 - frame.x) * width, (.5 - frame.y) * height, width, height);
    renderer.render(scene, camera);
  }

  function dispose() {
    trajectories.dispose();
    geometry.dispose();
    wires.dispose();
    material.dispose();
    wireMaterial.dispose();
    renderer.dispose();
  }

  return { blend: new Vector3(), resize, draw, dispose };
}
