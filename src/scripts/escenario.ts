import {
  BufferAttribute, BufferGeometry, PerspectiveCamera, Points, Scene, ShaderMaterial,
  Vector2, Vector3, WebGLRenderer,
} from 'three';
import { cortex, sampleLorenz, SAMPLES, ROW_WIDTH, TRAJECTORIES } from './fondo3d';
import { capas } from './red';
import type { Punto3D } from './camara3d';

// La misma curva sirve para el recorrido, los hitos y la proyección de la línea.
function route(t: number): Punto3D {
  return [(t - 2) * 255, 94 * Math.cos(2.48 * t + .65), (2 - t) * 190 + 70 * Math.sin(t * 3.1)];
}

function particles(model: SVGElement, count: number) {
  const field = cortex(model);
  const geometry = new BufferGeometry();
  const brain = new Float32Array(count * 3);
  const start = new Float32Array(count * 3);
  const end = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  const path = new Float32Array(count * 4);
  const nodes = capas.flat();
  const edges = capas.slice(1).flatMap((next, i) =>
    capas[i].flatMap(a => next.map(b => [a, b])));
  let value = 7928;
  const random = () => ((value = (Math.imul(value, 16807) + 71) >>> 0) / 4294967296);
  for (let i = 0; i < count; i++) {
    let x, y, d, attempts = 0;
    do {
      x = 44 + random() * 524;
      y = 34 + random() * 420;
      d = field(x,y);
      if (++attempts > 100) throw new Error('Silueta de la corteza no disponible');
    } while (d < 0);
    const u = x - 305, v = y - 206;
    const depth = Math.sqrt(Math.max(0, 1 - (u / 265) ** 2 - (v / 190) ** 2));
    const slope = field(x + 3, y + 4) - field(x - 3, y - 4);
    const relief = .12 + .88 * Math.exp(-d * 8) + .49 * Math.exp(-(((d - .36) * 4) ** 2));
    const rear = random() < .13;
    const halo = random() < .085;
    const haze = halo ? random() ** 2 * 140 : 0;
    const tone = halo ? .24 : Math.min(1, Math.max(.055, relief + slope * 1.04)) * (rear ? .38 : 1);
    brain.set([
      u + 4 * Math.sin(y * .086 + x * .044) + 1.4 * Math.sin(y * .25) + haze * (random() - .5),
      242 - y + 5 * Math.sin(x * .066 - y * .056) + 2 * Math.sin(x * .17 + y * .067) + haze * (random() - .5),
      (rear ? -1 : 1) * (depth * 100 + Math.sqrt(d) * 39 + random() * 8),
    ], i * 3);
    if (i % 10 < 6) {
      const [a, b] = edges[(Math.floor(i / 10) * 6 + i % 10) % edges.length];
      start.set(a, i * 3);
      end.set(b, i * 3);
    } else {
      const n = nodes[(Math.floor(i / 10) * 4 + i % 10 - 6) % nodes.length];
      const angle = random() * Math.PI * 2;
      const radius = random() < .32 ? 15 + random() * 1.5 : Math.sqrt(random()) * 10;
      const point = [n[0] + radius * Math.cos(angle), n[1] + radius * Math.sin(angle),
        n[2] + Math.sqrt(Math.max(0, 100 - radius * radius))];
      start.set(point, i * 3);
      end.set(point, i * 3);
    }
    seeds.set([random(), random(), random(), tone], i * 4);
    const bead = i % 5 === 0;
    const t = bead ? Math.floor(random() * 5) : random() * 7 - 1.5;
    const point = route(t);
    const a = random() * Math.PI * 2;
    const r = bead ? (random() < .5 ? 23 + random() * 1.5 : 11 * Math.sqrt(random()))
      : (i % 3 === 0 ? 1.8 : 9 + 86 * random() ** 4);
    path.set([point[0] + r * Math.cos(a), point[1] + r * Math.sin(a),
      point[2] + r * (random() - .5), bead ? 1 : r < 2 ? .88 : 3 / r], i * 4);
  }
  geometry.setAttribute('routePoint', new BufferAttribute(path, 4));
  geometry.setAttribute('position', new BufferAttribute(brain, 3));
  geometry.setAttribute('origin', new BufferAttribute(start, 3));
  geometry.setAttribute('destination', new BufferAttribute(end, 3));
  geometry.setAttribute('seed', new BufferAttribute(seeds, 4));
  return geometry;
}

const vertexShader = `
attribute vec3 origin, destination;
attribute vec4 seed, routePoint;
uniform sampler2D orbit;
uniform float clockTime, progress, dotSize, trail;
uniform vec2 screen;
uniform vec3 cursor;
varying vec4 colorDot;

vec3 readOrbit(int i) {
  return texelFetch(orbit, ivec2(i % ROW_WIDTH, i / ROW_WIDTH), 0).xyz;
}
vec4 state(float k) {
  if (k < .5 || k > 5.5) {
    float wave = sin(clockTime * 1.3 + position.x * .014 - position.y * .022);
    return vec4(position * (1. + wave * .008), seed.w * (.92 + .08 * wave));
  }
  if (k < 1.5) {
    float phase = fract(seed.x + clockTime * .025);
    float f = phase * float(SAMPLES - 1);
    int i = int(seed.y * float(TRAJECTORIES)) * SAMPLES + int(f);
    vec3 p = mix(readOrbit(i), readOrbit(i+1), fract(f));
    p *= vec3(1.22, .77, .7);
    p += (seed.xyz - .5) * (seed.z < .82 ? 1.5 : 8.);
    float pulse = pow(max(0.,cos(seed.x * 125.66)),14.);
    return vec4(p, (.40 + .6 * pulse) * smoothstep(0.,.012,min(phase,1.-phase)));
  }
  if (k > 4.5) {
    float glow = .72 + .28 * cos(routePoint.x * .028 - clockTime * 3.);
    return vec4(routePoint.xyz, routePoint.w * glow);
  }
  if (k > 3.5) {
    float z = fract(seed.z + clockTime * .055);
    float angle = 6.283185 * seed.x + z * .6 + clockTime * .095;
    float radius = 319. + seed.y * seed.y * 240. + 16. * sin(angle * 6. + z * 9.);
    float rings = pow(.5 + .5 * cos(z * 94.25), 9.);
    return vec4(radius * cos(angle), radius * .72 * sin(angle), z * 1510. - 780.,
      (.11 + rings * .56) * smoothstep(0.,.12,z) * (1. - smoothstep(.78,1.,z)));
  }
  if (k > 2.5) {
    // A perspective wireframe of a browser window.
    float side = floor(seed.x * 4.);
    float edge = 2. * fract(seed.x * 4. + clockTime * .046) - 1.;
    float s = side < 2. ? -1. : 1.;
    vec2 xy = mod(side,2.) < 1. ? vec2(s,edge) : vec2(edge,s);
    if (seed.z < .19) xy = vec2(edge,.78);
    float layer = floor(seed.y * 6.);
    vec3 p = vec3(xy * vec2(287.,192.), -layer * 27.);
    p.xy += (seed.yz - .5) * (seed.z > .83 ? 95. : 4.);
    return vec4(p, seed.z > .83 ? .12 : .42);
  }
  if (origin.x == destination.x) {
    return vec4(origin, .78 + .18 * sin(clockTime * 3. + origin.x * .03));
  }
  float at = fract(seed.x + clockTime * .16);
  float pulse = fract(clockTime * .56 + .012 * origin.z + .008 * destination.z - origin.x / 475.);
  float hot = 1. - smoothstep(.0,.055,abs(pulse - at));
  vec3 p = mix(origin,destination,at) + (seed.yzx-.5)*(1.6 + hot*4.);
  return vec4(p, .18 + hot * .82);
}
void main() {
  float chapter = floor(progress);
  float t = fract(progress);
  float warp = sin(t * 3.14159265);
  float f = smoothstep(seed.z * .14, .86 + seed.z * .14, t - trail * warp);
  vec4 point = state(chapter);
  if (f > 0.) point = mix(point, state(chapter + 1.), f);
  float burst = 4. * f * (1. - f);
  vec2 outwards = point.xy + (seed.xy - .5) * 350.;
  point.xy += burst * outwards * (1.2 + 1.5 * seed.z);
  point.z += burst * (seed.z - .34) * 800.;
  vec4 eye = modelViewMatrix * vec4(point.xyz,1.);
  vec4 clip = projectionMatrix * eye;
  vec2 pixel = (.5 + .5 * clip.xy / clip.w) * screen;
  vec2 offset = pixel - cursor.xy;
  float dist = length(offset);
  float push = (1. - smoothstep(0., cursor.z + .001, dist)) * cursor.z * .65;
  clip.xy += offset / max(dist, .01) * push * 2. / screen * clip.w;
  gl_Position = clip;
  float depth = clamp(1150./max(-eye.z,1.),.6,3.);
  float highlight = smoothstep(.968,1.,seed.y);
  gl_PointSize = dotSize * (1.12 + seed.y * 1.65 + highlight * 1.9) * depth;
  vec3 ink = vec3(6.,32.,31.) / 255.;
  vec3 turquoise = vec3(0.,143.,137.) / 255.;
  float alpha = point.w * (trail > 0. ? .22 * warp : 1.);
  colorDot = vec4(mix(turquoise, ink, step(.76,seed.z)), alpha);
}`;

const fragmentShader = `
varying vec4 colorDot;
void main() {
  float r = length(gl_PointCoord - .5);
  if (r > .5) discard;
  gl_FragColor = vec4(colorDot.rgb, colorDot.a * (1. - smoothstep(.26,.5,r)));
}`;

export function montar(canvas: HTMLCanvasElement, model: SVGElement) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!context) throw new Error('WebGL 2 no disponible');
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    throw new Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join(' '));
  };
  const scene = new Scene();
  const camera = new PerspectiveCamera(42,1,5,4000);
  const orbit = sampleLorenz();
  const cursor = new Vector3();
  const screen = new Vector2();
  const uniforms = {
    clockTime: { value: 0 }, progress: { value: 0 }, orbit: { value: orbit },
    cursor: { value: cursor }, screen: { value: screen }, dotSize: { value: 1 },
    trail: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms, defines: { ROW_WIDTH, SAMPLES, TRAJECTORIES },
    transparent: true, depthWrite: false, depthTest: false, vertexShader, fragmentShader,
  });
  const small = () => innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
  const cloud = new Points(particles(model, small() ? 18500 : 65000), material);
  cloud.frustumCulled = false;
  scene.add(cloud);
  // Use actual diagram coordinates so each line follows the projected curve.
  function onOrbit(x: number, y: number): Punto3D {
    const samples = orbit.image.data;
    if (!samples) throw new Error('Faltan los puntos de Lorenz');
    let distance = Infinity, best = 0;
    for (let j = 0; j < samples.length; j += 4) {
      const d = (samples[j] * 1.22 - x) ** 2 + (samples[j + 1] * .77 - y) ** 2;
      if (d < distance) { best = j; distance = d; }
    }
    return [samples[best] * 1.22, samples[best + 1] * .77, samples[best + 2] * .7];
  }
  const markers: Punto3D[][] = [
    [[-157,83,106], [156,45,103], [-89,-56,114]],
    [onOrbit(-156, 72), onOrbit(172, 18), onOrbit(-87, -96)],
    [capas[0][3], capas[3][1], capas[1][1]],
    [[-287, 131, 0], [287, 15, 0], [-287, -122, 0]],
    [[-319, 121, 0], [319, 15, 0], [-319, -118, 0]],
    Array.from({length: 5}, (_, i) => route(i)),
  ];
  const pin = new Vector3();
  function project(chapter: number, index: number) {
    pin.set(...markers[chapter][index]).applyMatrix4(cloud.matrixWorld).project(camera);
    const x = (.5 + .5 * pin.x) * screen.x, y = (.5 + .5 * pin.y) * screen.y;
    const dx = x - cursor.x, dy = y - cursor.y;
    const dist = Math.hypot(dx,dy);
    const u = Math.min(1, dist / (cursor.z + .001));
    const offset = (1 - u * u * (3 - 2 * u)) * cursor.z * .65 / Math.max(.01,dist);
    return [x + dx * offset, screen.y - y - dy * offset];
  }

  function resize(w: number, h: number) {
    const count = small() ? 18500 : 65000;
    if (cloud.geometry.getAttribute('position').count < count) {
      cloud.geometry.dispose();
      cloud.geometry = particles(model,count);
    }
    cloud.geometry.setDrawRange(0,count);
    screen.set(w,h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, small() ? 1.75 : 1.5));
    renderer.setSize(w,h,false);
  }

  function paint(time: number, journey: number, tilt: number, span: number, center: number, step: number) {
    const { x: w, y: h } = screen;
    uniforms.progress.value = journey;
    uniforms.clockTime.value = time;
    uniforms.dotSize.value = renderer.getPixelRatio() * (small() ? .95 : Math.max(.78, Math.min(1.6,span / 585)));
    const along = Math.max(0, 1 - Math.abs(journey - 5) * 2);
    // El marco y el túnel dejan libre el centro para la captura y la tesis.
    const media = Math.max(0, Math.min(1, journey - 2, 5 - journey));
    const rotation = 1 - media * .4 - along * .6;
    cloud.rotation.set(
      Math.sin(time * .45) * .14 * rotation,
      (Math.sin(time * .58) * .46 + tilt * .58) * rotation,
      Math.sin(time * .4) * .075 * rotation,
    );
    const zoom = Math.sin(Math.PI * (journey % 1));
    const [x,y,z] = route(step);
    // La cámara sigue el eje de la trayectoria aun cuando gira la nube.
    camera.position.set(x * along, y * .34 * along, z * along).applyQuaternion(cloud.quaternion);
    camera.position.z += 1190 - 115 * tilt - 245 * zoom;
    camera.fov = 360 / Math.PI * Math.atan(h * 270 / (span * 1190));
    camera.setViewOffset(w,h,0,h * .5 - center,w,h);
    // Sparse time samples give the moving dots a tail without retaining old frames.
    renderer.autoClear = true;
    if (zoom > .03) {
      for (const tail of [.062,.03]) {
        uniforms.trail.value = tail;
        renderer.render(scene,camera);
        renderer.autoClear = false;
      }
    }
    uniforms.trail.value = 0;
    renderer.render(scene,camera);
  }
  function dispose() {
    cloud.geometry.dispose();
    orbit.dispose();
    material.dispose();
    renderer.dispose();
  }
  return { resize, paint, project, cursor, dispose };
}
