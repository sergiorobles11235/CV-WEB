import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, Line,
  LineBasicMaterial, NormalBlending, PerspectiveCamera, Points, Scene, ShaderMaterial,
  WebGLRenderer,
} from 'three';
import { DEFAULT_GAP, DT, START_A, STEPS, integrateLorenz, lorenzStep } from './lorenz';
import type { Punto3D } from './camara3d';

export type LorenzView = {
  progress: number;
  gap: number;
  turn: number;
  pitch: number;
  phase: number;
  presence: number;
  focus: number;
  day: boolean;
};

const vertex = `
uniform float pixelSize;
uniform float opacity;
uniform float phase;
varying float strength;
void main() {
  vec4 eye = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * eye;
  float flicker = 0.86 + 0.14 * sin(dot(position, vec3(0.38, 0.25, 0.12)) + phase);
  strength = opacity * flicker;
  gl_PointSize = clamp(pixelSize * 96.0 / -eye.z, 1.4, 12.0);
}`;
const fragment = `
uniform vec3 tint;
varying float strength;
void main() {
  float radius = length(gl_PointCoord - 0.5) * 2.0;
  float glow = exp(-radius * radius * 4.0) * (1.0 - smoothstep(0.61, 1.0, radius));
  gl_FragColor = vec4(tint, strength * glow);
  #include <colorspace_fragment>
}`;

function makeTrace(history: Punto3D[], stride: number) {
  const length = Math.floor((history.length - 1) / stride) + 1;
  const positions = new Float32Array(length * 3);
  function update(points: Punto3D[]) {
    for (let i = 0; i < length; i++) {
      const [x, y, z] = points[i * stride];
      positions.set([x, z - 24, y], i * 3);
    }
  }
  update(history);
  const geometry = new BufferGeometry();
  const buffer = new BufferAttribute(positions, 3);
  geometry.setAttribute('position', buffer);
  geometry.computeBoundingSphere();

  const material = new ShaderMaterial({
    uniforms: {
      opacity: { value: 1 },
      tint: { value: new Color() },
      phase: { value: 0 },
      pixelSize: { value: 3 },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const line = new LineBasicMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const nodes = new Group();
  const path = new Line(geometry, line);
  const cloud = new Points(geometry, material);
  nodes.add(path, cloud);

  function set(next: Punto3D[]) {
    update(next);
    buffer.needsUpdate = true;
    geometry.computeBoundingSphere();
  }

  function appearance(
    count: number, color: string, opacity: number, phase: number, size: number, day: boolean,
  ) {
    nodes.visible = opacity > 0.005 && count > 0;
    if (!nodes.visible) return;
    geometry.setDrawRange(0, Math.min(length, count));
    material.uniforms.tint.value.set(color);
    material.uniforms.opacity.value = opacity;
    material.uniforms.phase.value = phase;
    material.uniforms.pixelSize.value = size;
    material.blending = day ? NormalBlending : AdditiveBlending;
    line.color.set(color);
    line.opacity = opacity * (day ? 0.28 : 0.24);
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
    line.dispose();
  }

  return { nodes, length, set, appearance, dispose };
}

export function createFondo3D(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(39, 1, 1, 460);
  let width = 1;
  let height = 1;
  let ratio = 1;
  let gap = DEFAULT_GAP;
  const a = integrateLorenz(START_A, STEPS);
  let b = integrateLorenz([1 + gap, 1, 1], STEPS);
  const atmosphere = integrateLorenz([1.022, 1.014, 1], STEPS);
  const atlas = makeTrace(atmosphere, 3);
  const stride = 3;
  const traceA = makeTrace(a, stride);
  const traceB = makeTrace(b, stride);
  const tipA = makeTrace([a[0]], 1);
  const tipB = makeTrace([b[0]], 1);
  const traces = [atlas, traceA, traceB, tipA, tipB];
  traces.forEach(({ nodes }) => scene.add(nodes));

  function resize(w: number, h: number) {
    width = Math.max(1, w);
    height = Math.max(1, h);
    ratio = Math.min(window.devicePixelRatio || 1, width < 760 ? 1.2 : 1.55);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
  }

  function draw(view: LorenzView) {
    if (gap !== view.gap) {
      gap = view.gap;
      b = integrateLorenz([1 + gap, 1, 1], STEPS);
      traceB.set(b);
    }
    const step = lorenzStep(view.progress);
    const p = view.progress;
    const mobile = width < 850;
    const focus = view.focus;
    const ambientYaw = Math.sin(view.phase * 0.6) * 0.16;
    const yaw = 0.35 + view.turn - 0.67 * Math.sin(p * Math.PI * 0.9) * focus + ambientYaw;
    const pitch = 0.16 + focus * 0.16 + view.pitch;
    const aspect = width / height;
    const distance = 90 + Math.max(0, (0.89 / Math.max(aspect, 0.36) - 1)) * 72 - focus * (mobile ? 9 : 18);

    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * distance,
      Math.sin(pitch) * distance,
      Math.cos(yaw) * Math.cos(pitch) * distance,
    );
    camera.lookAt(0, 0, 0);
    const centerX = mobile ? 0.5 : 0.75 - focus * 0.09;
    const centerY = mobile ? 0.59 - focus * 0.08 : 0.51;
    camera.setViewOffset(width, height, (0.5 - centerX) * width, (0.5 - centerY) * height, width, height);

    const primary = view.day ? '#17653e' : '#8af7ae';
    const second = view.day ? '#966219' : '#ffcc84';
    const count = Math.floor(step / stride) + 1;
    const brightness = view.day ? 0.96 : 1;
    const shade = view.presence * brightness;
    const size = ratio * (mobile ? 3.2 : 3.5);
    atlas.appearance(atlas.length, view.day ? '#317b55' : '#49c98b',
      shade * (0.53 - 0.24 * focus), view.phase, size, view.day);
    traceA.appearance(count, primary, shade * (0.18 + focus * 0.77), view.phase, size * 1.18, view.day);
    traceB.appearance(count, second, shade * (0.10 + focus * 0.72), view.phase, size * 1.12, view.day);
    if (focus > 0.1) {
      tipA.set([a[step]]);
      tipB.set([b[step]]);
    }
    tipA.appearance(1, primary, shade * focus, 0, size * 3.1, view.day);
    tipB.appearance(1, second, shade * focus, 0, size * 3.1, view.day);
    renderer.render(scene, camera);
    return {
      time: step * DT,
      separation: Math.hypot(a[step][0] - b[step][0], a[step][1] - b[step][1], a[step][2] - b[step][2]),
      point: a[step],
    };
  }

  function dispose() {
    traces.forEach((trace) => trace.dispose());
    renderer.dispose();
  }

  return { resize, draw, dispose };
}
