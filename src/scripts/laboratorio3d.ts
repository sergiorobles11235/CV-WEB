import * as THREE from 'three';
import { recorrido, tramo } from './recorrido';

const waveVertex = `
attribute vec2 aSeed;
uniform float uTime, uPhase, uPulse, uScale, uDay;
uniform vec2 uPulsePos;
varying vec3 vTint;
varying float vEnergy, vCrest;

void main() {
  vec2 s1 = vec2(-95.0, 0.0);
  vec2 s2 = vec2(95.0, 0.0);
  float r1 = length(position.xz - s1);
  float r2 = length(position.xz - s2);

  float h1 = cos(r1 * 0.088 - uTime * 2.3) / (1.0 + r1 * 0.011);
  float h2 = cos(r2 * 0.088 - uTime * 2.3 + uPhase) / (1.0 + r2 * 0.011);

  float rp = length(position.xz - uPulsePos);
  float hp = sin(rp * 0.135 - (1.0 - uPulse) * 14.0) * uPulse * exp(-rp * 0.0075);

  float sum = h1 + h2;
  float amp = sum * 25.0 + hp * 28.0;
  vec3 p = vec3(position.x, amp, position.z);

  vec4 q = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * q;

  float normAmp = clamp(sum * 0.5 + 0.5, 0.0, 1.0);
  float radial = clamp(length(position.xz) / 280.0, 0.0, 1.0);
  vec3 night = mix(vec3(0.08, 0.93, 1.0), vec3(0.19, 0.47, 1.0), smoothstep(0.15, 0.72, normAmp));
  night = mix(night, vec3(0.68, 0.37, 1.0), smoothstep(0.55, 1.0, radial * 0.55 + (1.0 - normAmp) * 0.5));

  vec3 light = mix(vec3(0.0, 0.19, 0.54), vec3(0.0, 0.56, 0.62), normAmp);
  light = mix(light, vec3(0.78, 0.31, 0.11), smoothstep(0.62, 1.0, abs(sum) * 0.55));

  vTint = mix(night, light, uDay);
  vCrest = smoothstep(0.35, 1.45, abs(sum) + abs(hp) * 1.4);
  float depthFade = smoothstep(-260.0, 160.0, q.z);
  vEnergy = (0.16 + 0.72 * vCrest) * (0.45 + 0.55 * depthFade) * (0.78 + 0.22 * aSeed.x);
  vEnergy *= (1.0 + uPulse * 0.35);

  gl_PointSize = max(1.3, uScale * (1.25 + vCrest * 1.65 + aSeed.y * 0.45) * 620.0 / -q.z);
}
`;

const waveFragment = `
uniform float uDay;
varying vec3 vTint;
varying float vEnergy, vCrest;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float soft = 1.0 - smoothstep(0.14, 1.0, d);
  vec3 col = mix(vTint, vec3(0.96, 1.0, 1.0), vCrest * (1.0 - uDay) * 0.32 * (1.0 - smoothstep(0.0, 0.5, d)));
  gl_FragColor = vec4(col, min(1.0, soft * vEnergy));
}
`;

export function mountLaboratorio3D(stage: HTMLElement): void {
  const maybeCanvas = stage.querySelector<HTMLCanvasElement>('[data-wave-canvas]');
  const maybeSection = stage.closest('section');
  if (!maybeCanvas || !maybeSection) return;

  const canvas: HTMLCanvasElement = maybeCanvas;
  const section: HTMLElement = maybeSection;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return;
  }

  const phaseInput = section.querySelector<HTMLInputElement>('#phase');
  const outputEl = phaseInput?.parentElement?.querySelector<HTMLOutputElement>('output') ?? null;
  const resetBtn = section.querySelector<HTMLButtonElement>('[data-wave-reset]');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 10, 1800);
  camera.position.set(0, 215, 420);
  camera.lookAt(0, -10, 0);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 760px)').matches;
  const cols = compact ? 92 : 144;
  const count = cols * cols;

  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 2);

  let idx = 0;
  for (let z = 0; z < cols; z += 1) {
    const vz = (z / (cols - 1) - 0.5) * 330;
    for (let x = 0; x < cols; x += 1) {
      const vx = (x / (cols - 1) - 0.5) * 440;
      positions[idx * 3] = vx;
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = vz;
      seeds[idx * 2] = ((idx * 73) % 997) / 997;
      seeds[idx * 2 + 1] = ((idx * 199) % 991) / 991;
      idx += 1;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 2));

  const uniforms = {
    uTime: { value: 0 },
    uPhase: { value: Math.PI / 2 },
    uPulse: { value: 0 },
    uPulsePos: { value: new THREE.Vector2(0, 0) },
    uScale: { value: 1 },
    uDay: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: waveVertex,
    fragmentShader: waveFragment,
    transparent: true,
    depthWrite: false,
  });

  const group = new THREE.Group();
  const wavePoints = new THREE.Points(geometry, material);
  group.add(wavePoints);

  // Dos anillos de fuente puntual para anclar visualmente el origen de las ondas
  const ringGeo = new THREE.TorusGeometry(13, 1.35, 10, 48);
  const ringMatA = new THREE.MeshBasicMaterial({ color: 0x68e5f1, transparent: true, opacity: 0.72 });
  const ringMatB = new THREE.MeshBasicMaterial({ color: 0xae5eff, transparent: true, opacity: 0.72 });
  const ringA = new THREE.Mesh(ringGeo, ringMatA);
  const ringB = new THREE.Mesh(ringGeo, ringMatB);
  ringA.position.set(-95, 4, 0);
  ringB.position.set(95, 4, 0);
  ringA.rotation.x = Math.PI / 2;
  ringB.rotation.x = Math.PI / 2;
  group.add(ringA, ringB);

  scene.add(group);

  let paused = motion.matches;
  let visible = false;
  let frame = 0;
  let last = performance.now();
  let elapsed = 0;
  let scroll = 0;
  let manual = false;
  let targetPhaseDeg = 90;
  let currentPhaseDeg = 90;
  let px = 0;
  let py = 0;

  function syncPhaseSlider(deg: number): void {
    const rounded = Math.round(deg);
    if (phaseInput) phaseInput.value = String(rounded);
    if (outputEl) outputEl.value = `${rounded}°`;
  }

  function draw(now: number): void {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) elapsed += dt;

    currentPhaseDeg += (targetPhaseDeg - currentPhaseDeg) * (paused ? 1 : 1 - Math.exp(-dt * 8));
    uniforms.uTime.value = elapsed;
    uniforms.uPhase.value = (currentPhaseDeg * Math.PI) / 180;
    uniforms.uPulse.value = Math.max(0, uniforms.uPulse.value - dt * 0.75);

    const drift = motion.matches ? 0 : scroll;
    const ease = paused ? 1 : 1 - Math.exp(-dt * 4);
    const targetRotY = (drift - 0.5) * 0.55 + px * 0.36;
    const targetRotX = 0.08 + py * 0.24 - drift * 0.14;
    group.rotation.y += (targetRotY - group.rotation.y) * ease;
    group.rotation.x += (targetRotX - group.rotation.x) * ease;

    const pulseScaleA = 1 + 0.18 * Math.cos(elapsed * 2.3);
    const pulseScaleB = 1 + 0.18 * Math.cos(elapsed * 2.3 - uniforms.uPhase.value);
    ringA.scale.setScalar(pulseScaleA);
    ringB.scale.setScalar(pulseScaleB);

    renderer.render(scene, camera);
    if (visible && !paused && !document.hidden) {
      frame = requestAnimationFrame(draw);
    }
  }

  function requestDraw(): void {
    if (!frame && visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }

  function resize(): void {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, compact ? 2 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uScale.value = Math.max(0.65, h / 360) * dpr * (compact ? 1.15 : 1);
    if (visible) {
      renderer.render(scene, camera);
    }
  }

  function applyTheme(): void {
    const day = document.documentElement.dataset.atmosfera === 'day';
    uniforms.uDay.value = day ? 1 : 0;
    material.blending = day ? THREE.NormalBlending : THREE.AdditiveBlending;
    ringMatA.color.set(day ? 0x005f89 : 0x68e5f1);
    ringMatB.color.set(day ? 0xc74f1c : 0xae5eff);
    if (visible) renderer.render(scene, camera);
  }

  if (phaseInput) {
    if (phaseInput.parentElement) phaseInput.parentElement.hidden = false;
    phaseInput.addEventListener('input', () => {
      manual = true;
      targetPhaseDeg = Number(phaseInput.value);
      syncPhaseSlider(targetPhaseDeg);
      if (resetBtn) resetBtn.hidden = false;
      requestDraw();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      manual = false;
      resetBtn.hidden = true;
      targetPhaseDeg = 360 * tramo(0.07, 0.94, scroll);
      syncPhaseSlider(targetPhaseDeg);
      requestDraw();
    });
  }

  recorrido(
    section,
    (p, reduced) => {
      scroll = p;
      if (!manual && !reduced) {
        targetPhaseDeg = 360 * tramo(0.07, 0.94, p);
        syncPhaseSlider(targetPhaseDeg);
      }
      requestDraw();
    },
    false,
  );

  stage.addEventListener('pointermove', (e) => {
    if (paused) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    px = (e.clientX - rect.left) / rect.width - 0.5;
    py = (e.clientY - rect.top) / rect.height - 0.5;
  });

  stage.addEventListener('pointerleave', () => {
    px = 0;
    py = 0;
  });

  stage.addEventListener('pointerdown', (e) => {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 360;
    const nz = ((e.clientY - rect.top) / rect.height - 0.5) * 260;
    uniforms.uPulsePos.value.set(nx, nz);
    uniforms.uPulse.value = 1;
    requestDraw();
  });

  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) {
        resize();
        requestDraw();
      }
    },
    { rootMargin: '120px' },
  ).observe(section);

  document.addEventListener('visibilitychange', requestDraw);
  window.addEventListener('cv:atmosfera-change', applyTheme);
  motion.addEventListener('change', () => {
    paused = motion.matches;
    requestDraw();
  });

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stage.classList.remove('ready');
    visible = false;
  });

  canvas.addEventListener('webglcontextrestored', () => {
    stage.classList.add('ready');
    visible = true;
    resize();
    requestDraw();
  });

  syncPhaseSlider(targetPhaseDeg);
  applyTheme();
  resize();
  stage.classList.add('ready');
}
