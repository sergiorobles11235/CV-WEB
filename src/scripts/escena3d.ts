import { recorrido, tramo } from './recorrido';
import * as THREE from 'three';

// Distance from the outlines and fissures controls local depth and point density.
function cortex(model: SVGElement) {
  const map = document.createElement('canvas');
  map.width = 600;
  map.height = 480;
  const ctx = map.getContext('2d', { willReadFrequently: true })!;
  const paths = [...model.querySelectorAll('path')].map((p) => new Path2D(p.getAttribute('d')!));
  ctx.fillStyle = 'white';
  paths.slice(0, -1).forEach((p) => ctx.fill(p));
  const mask = ctx.getImageData(0, 0, 600, 480).data;
  ctx.lineJoin = ctx.lineCap = 'round';
  for (let r = 22; r > 0; r--) {
    ctx.lineWidth = r * 2;
    ctx.strokeStyle = 'rgb(' + [r * 11, r * 11, r * 11].join(',') + ')';
    paths.forEach((p) => ctx.stroke(p));
  }
  const relief = ctx.getImageData(0, 0, 600, 480).data;
  return (x: number, y: number) => {
    const i = (Math.floor(x) + Math.floor(y) * 600) * 4;
    return mask[i + 3] ? relief[i] / 255 : -1;
  };
}

const vertexShader = `
attribute vec3 knot, terrain;
attribute vec2 seed;
uniform float time, scale, day, pulse;
uniform vec3 weights;
varying vec3 tint;
varying float energy, star;
void main(){
  vec3 p = position*weights.x + knot*weights.y + terrain*weights.z;
  float spread = 1.-dot(weights,weights);
  p += vec3(sin(seed.x*455.), cos(seed.x*376.),sin(seed.y*34.))*spread*150.;
  p.y += weights.z * 16.*sin(p.x*.022+time+p.z*.016);
  float wave = sin(time*1.1+length(p)*.034+seed.y*.6);
  p *= 1.+.01*wave + pulse*.04;
  vec4 q = modelViewMatrix*vec4(p,1.);
  gl_Position = projectionMatrix*q;
  float blend = smoothstep(-215.,200.,p.x*.77-p.y*.67+wave*32.);
  vec3 night = mix(vec3(.23,.95,.57), vec3(.14,.63,.45),smoothstep(.02,.56,blend));
  night = mix(night,vec3(.92,.76,.44),smoothstep(.47,1.,blend));
  vec3 light = mix(vec3(.03,.27,.15),vec3(.10,.51,.33),blend);
  light = mix(light,vec3(.64,.42,.16),smoothstep(.69,1.,blend));
  tint = mix(night,light,day);
  star = step(.993,seed.x);
  float glow = pow(max(0.,sin(p.x*.022-p.y*.019-time*1.6)),14.);
  float front = smoothstep(-95.,110.,p.z);
  float intensity = mix(seed.y,.56,1.-weights.x);
  energy = (.085+.72*intensity)*(.34+front*.66)*(.58+seed.x*.52+glow*.45);
  energy *= (1.+pulse*.6)*(1.-spread*.68);
  gl_PointSize = max(1.,scale*(1.05+1.25*seed.x+star*10.)*930./-q.z);
}`;
const fragmentShader = `
uniform float day;
varying vec3 tint;
varying float energy, star;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  if(d>1.) discard;
  float falloff=1.-smoothstep(.16,1.,d);
  float alpha=mix(falloff*energy,(exp(-d*4.5)*.78+1.-smoothstep(.08,.27,d))*energy*3.,star);
  vec3 color=mix(tint,vec3(.96,1.,1.),star*(1.-day)*.85*(1.-smoothstep(.0,.4,d)));
  gl_FragColor=vec4(color,min(1.,alpha));
}`;

export function mountEscena3D(canvas: HTMLCanvasElement) {
  const root = canvas.parentElement!;
  const hero = root.closest('section')!;
  const field = cortex(root.querySelector('svg.model')!);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 10, 2200);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 760px)').matches;
  const count = compact ? 46000 : 104000;
  const points = new Float32Array(count * 3),
    knot = points.slice(),
    terrain = points.slice();
  const seeds = new Float32Array(count * 2);
  const { sin, cos, random, sqrt, PI } = Math;
  const nodes: number[][] = [];
  for (let i = 0; i < count; i++) {
    let x = 0,
      y = 0,
      d = -1;
    do {
      x = 45 + random() * 520;
      y = 35 + random() * 420;
      d = field(x, y);
    } while (d < 0);
    const t = x - 300,
      v = y - 221;
    const a = t + 4 * sin(y * 0.082 + x * 0.04) + 1.5 * sin(y * 0.22);
    const b = 242 - y + 5 * sin(x * 0.066 - y * 0.056) + 2 * sin(x * 0.172 + y * 0.067);
    const depth = sqrt(Math.max(0, 1 - (t * t) / 72000 - (v * v) / 43200));
    const z = (random() < 0.18 ? -1 : 1) * (depth * 115 + sqrt(d) * 36 + random() * 9);
    const haze = random() < 0.083;
    const jitter = haze ? random() ** 3 * 200 : 0;
    const pos = [
      a + jitter * (random() - 0.5),
      b + jitter * (random() - 0.5),
      z + jitter * (random() - 0.5),
    ];
    points.set(pos, i * 3);
    const strength = haze
      ? 0.24
      : 0.12 + Math.exp(-d * 13) * 0.82 + 0.72 * Math.exp(-(((d - 0.44) * 3.8) ** 2));
    seeds.set([random(), strength], i * 2);
    if (i < 330 && z > 0) nodes.push(pos);
    const u = random() * PI * 2,
      r = 151 + 68 * cos(3 * u),
      w = random() * PI * 2,
      thickness = 18 + random() ** 2 * 23;
    knot.set(
      [
        (r + thickness * cos(w)) * cos(2 * u),
        (r + thickness * cos(w)) * sin(2 * u),
        94 * sin(3 * u) + thickness * sin(w),
      ],
      i * 3,
    );
    const h = random() * 2 - 1,
      k = random() * 2 - 1;
    const height =
      sin(6 * h + cos(k * 4)) * 30 +
      cos(5 * k + h) * 24 +
      105 * Math.exp(-5 * (h * h + k * k)) +
      sin(18 * k + 8 * h) * 6;
    terrain.set([h * 249, height - k * 104 - 43, k * 180], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, values] of Object.entries({ position: points, knot, terrain, seed: seeds })) {
    geometry.setAttribute(name, new THREE.BufferAttribute(values, name === 'seed' ? 2 : 3));
  }
  const weights = new THREE.Vector3(1, 0, 0);
  const uniforms = {
    weights: { value: weights },
    time: { value: 0 },
    scale: { value: 1 },
    day: { value: 0 },
    pulse: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
  });
  const cluster = new THREE.Group();
  cluster.add(new THREE.Points(geometry, material));
  const links: number[] = [];
  nodes.forEach((a, i) =>
    nodes.slice(i + 1).forEach((b) => {
      if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 51) links.push(...a, ...b);
    }),
  );
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(links, 3));
  const wire = new THREE.LineBasicMaterial({
    color: 0x9eeeb8,
    transparent: true,
    depthWrite: false,
  });
  cluster.add(new THREE.LineSegments(lines, wire));
  scene.add(cluster);
  let paused = motion.matches,
    visible = true,
    frame = 0,
    last = 0,
    elapsed = 0,
    mode = 0,
    px = 0,
    py = 0;
  let scroll = 0;
  const passages = [...hero.querySelectorAll<HTMLElement>('.passage')];
  const number = hero.querySelector<HTMLElement>('.num')!;
  const title = hero.querySelector<HTMLElement>('[data-scene-name]')!;
  const halo = root.querySelector<SVGElement>('.orbits')!;
  const bar = hero.querySelector<HTMLElement>('.rule')!;
  const portrait = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');
  const names = ['Red neuronal', 'Nudo toroidal', 'Topografía 3D'];
  const pause = hero.querySelector<HTMLButtonElement>('[data-pause]')!;
  function draw(now: number) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) elapsed += dt;
    const travel = 4 * (weights.x * weights.y + weights.y * weights.z);
    uniforms.time.value = elapsed;
    uniforms.pulse.value = Math.max(0, uniforms.pulse.value - dt * 0.85);
    wire.opacity = 0.18 * weights.x ** 3;
    const ease = paused ? 1 : 1 - Math.exp(-dt * 3);
    const drift = motion.matches ? 0 : scroll;
    const turn = Math.PI * 2 * tramo(0.1, 0.77, drift);
    cluster.rotation.y +=
      (0.1 * sin(elapsed * 0.36) +
        px * 0.31 +
        turn +
        weights.y * sin(elapsed * 0.51) * 0.44 +
        tramo(0.78, 1, drift) * 0.66 -
        cluster.rotation.y) *
      ease;
    cluster.rotation.x +=
      (0.06 * cos(elapsed * 0.34) + py * 0.2 - drift * 0.26 + travel * 0.45 - cluster.rotation.x) *
      ease;
    cluster.rotation.z = 0.035 * sin(elapsed * 0.41) - drift * 0.09;
    camera.position.z = 912 + travel * 130 - 145 * tramo(0.83, 1, drift);
    renderer.render(scene, camera);
    if (visible && !paused && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function requestDraw() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const width = root.clientWidth,
      height = root.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio, compact ? 2 : 1.65);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    uniforms.scale.value = Math.max(0.57, height / 680) * dpr * (compact ? 1.24 : 1);
    requestDraw();
  }
  function theme() {
    const day = document.documentElement.dataset.atmosfera === 'day';
    uniforms.day.value = day ? 1 : 0;
    material.blending = day ? THREE.NormalBlending : THREE.AdditiveBlending;
    wire.color.set(day ? 0x245740 : 0x9eeeb8);
    requestDraw();
  }
  function play(value: boolean) {
    paused = !value;
    pause.setAttribute('aria-label', paused ? 'Reproducir animación' : 'Pausar animación');
    pause.dataset.stopped = String(paused);
    requestDraw();
  }
  pause.onclick = () => play(paused);
  recorrido(hero, (p, reduced) => {
    const first = reduced ? 0 : tramo(0.10, 0.37, p);
    const second = reduced ? 0 : tramo(0.48, 0.76, p);
    hero.style.setProperty('--terrain-exit', String(reduced ? 0 : tramo(0.76, 1, p)));
    scroll = p;
    weights.set(1 - first, first - second, second);
    const next = second >= 0.5 ? 2 : first >= 0.5 ? 1 : 0;
    if (next !== mode) {
      mode = next;
      number.textContent = '0' + (mode + 1);
      title.textContent = names[mode];
    }
    bar.style.setProperty('--progress', String(p));
    const travel = 4 * (weights.x * weights.y + weights.y * weights.z);
    halo.style.transform = 'rotate(' + (reduced ? 0 : p * 52) + 'deg)';
    halo.style.opacity = String(0.86 - 0.68 * second);
    const left = portrait.matches ? 0 : travel * 6;
    root.style.translate = -left + '% 0';
    passages.forEach((el, i) => {
      const strength = weights.getComponent(i);
      el.style.opacity = mode === i ? String(0.88 + 0.12 * tramo(0.5, 0.81, strength)) : '0';
      el.setAttribute('aria-hidden', String(hero.classList.contains('running') ? mode !== i : i !== 0));
      el.style.transform =
        'translateY(' + (reduced ? 0 : (1 - strength) * (i < first + second ? -25 : 25)) + 'px)';
    });
    requestDraw();
  });
  root.onpointermove = (e) => {
    if (paused) return;
    const rect = root.getBoundingClientRect();
    px = (e.clientX - rect.left) / rect.width - 0.5;
    py = (e.clientY - rect.top) / rect.height - 0.5;
  };
  root.onpointerleave = () => {
    px = py = 0;
  };
  root.onpointerdown = () => {
    if (!paused) uniforms.pulse.value = 1;
  };
  new ResizeObserver(resize).observe(root);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    requestDraw();
  }).observe(hero);
  document.addEventListener('visibilitychange', requestDraw);
  window.addEventListener('cv:atmosfera-change', theme);
  motion.addEventListener('change', () => play(!motion.matches));
  const nav = hero.querySelector<HTMLElement>('[data-scenes]')!;
  canvas.addEventListener('webglcontextlost', () => {
    root.classList.remove('ready');
    nav.hidden = true;
    hero.classList.remove('running');
    passages.forEach((el, i) => el.setAttribute('aria-hidden', String(i !== 0)));
    visible = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    root.classList.add('ready');
    nav.hidden = false;
    hero.classList.add('running');
    passages.forEach((el, i) => el.setAttribute('aria-hidden', String(mode !== i)));
    visible = true;
    resize();
  });
  resize();
  theme();
  play(!paused);
  root.classList.add('ready');
  nav.hidden = false;
}
