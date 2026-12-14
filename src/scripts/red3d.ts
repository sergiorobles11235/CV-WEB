import * as THREE from 'three';
import { recorrido, tramo } from './recorrido';

const signalVert = `
attribute float aStrength;
uniform float uPixelRatio;
varying float vStrength;

void main() {
  vStrength = aStrength;
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPos;
  gl_PointSize = max(2.5, (20.0 + aStrength * 14.0) * uPixelRatio * 420.0 / -mvPos.z);
}
`;

const signalFrag = `
uniform vec3 uColorPrimary, uColorAccent;
uniform float uDay;
varying float vStrength;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float glow = 1.0 - smoothstep(0.08, 1.0, d);
  vec3 col = mix(uColorPrimary, uColorAccent, clamp(vStrength, 0.0, 1.0));
  vec3 core = mix(col, vec3(0.98, 1.0, 1.0), (1.0 - uDay) * 0.35 * (1.0 - d));
  gl_FragColor = vec4(core, glow);
}
`;

interface SignalPacket {
  layer: number;
  fromIdx: number;
  toIdx: number;
  progress: number;
  strength: number;
}

const ARCH = [4, 7, 7, 3] as const;

export function mountRed3D(stage: HTMLElement): void {
  const maybeCanvas = stage.querySelector<HTMLCanvasElement>('[data-network-canvas]');
  const maybeSection = stage.closest('section');
  if (!maybeCanvas || !maybeSection) return;

  const canvas: HTMLCanvasElement = maybeCanvas;
  const section: HTMLElement = maybeSection;
  const fireBtn = section.querySelector<HTMLButtonElement>('[data-network-fire]');

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 10, 1600);
  camera.position.set(0, 12, 540);
  camera.lookAt(0, 0, 0);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 760px)').matches;

  const group = new THREE.Group();
  const layerPositions: THREE.Vector3[][] = [];
  const activations: number[][] = [];
  const neuronMeshes: THREE.Mesh[][] = [];
  const haloMeshes: THREE.Mesh[][] = [];

  const sphereGeo = new THREE.SphereGeometry(6.4, 16, 16);
  const haloGeo = new THREE.SphereGeometry(12.2, 16, 16);

  ARCH.forEach((count, lIdx) => {
    const x = -175 + (lIdx / (ARCH.length - 1)) * 350;
    const zCurve = Math.sin((lIdx / (ARCH.length - 1)) * Math.PI) * 58;
    const positions: THREE.Vector3[] = [];
    const acts: number[] = [];
    const meshes: THREE.Mesh[] = [];
    const halos: THREE.Mesh[] = [];

    for (let i = 0; i < count; i += 1) {
      const vNorm = i / Math.max(1, count - 1) - 0.5;
      const y = vNorm * (count >= 7 ? 175 : 118);
      const z = zCurve + Math.cos(i * 1.45 + lIdx * 1.2) * 34;
      const pos = new THREE.Vector3(x, y, z);
      positions.push(pos);
      acts.push(0.16);

      const mat = new THREE.MeshBasicMaterial({ color: 0x68e5f1, transparent: true, opacity: 0.95 });
      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.position.copy(pos);
      group.add(mesh);
      meshes.push(mesh);

      const hMat = new THREE.MeshBasicMaterial({
        color: 0x68e5f1,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(haloGeo, hMat);
      halo.position.copy(pos);
      group.add(halo);
      halos.push(halo);
    }

    layerPositions.push(positions);
    activations.push(acts);
    neuronMeshes.push(meshes);
    haloMeshes.push(halos);
  });

  // Sinapsis 3D reales entre capas consecutivas
  const synVerts: number[] = [];
  for (let l = 0; l < layerPositions.length - 1; l += 1) {
    for (let i = 0; i < layerPositions[l].length; i += 1) {
      for (let j = 0; j < layerPositions[l + 1].length; j += 1) {
        const a = layerPositions[l][i];
        const b = layerPositions[l + 1][j];
        synVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
  }
  const synGeo = new THREE.BufferGeometry();
  synGeo.setAttribute('position', new THREE.Float32BufferAttribute(synVerts, 3));
  const synMat = new THREE.LineBasicMaterial({
    color: 0x68e5f1,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  group.add(new THREE.LineSegments(synGeo, synMat));

  // Paquetes de señal viajando en 3D por las sinapsis
  const MAX_SIGNALS = 140;
  const sigPositions = new Float32Array(MAX_SIGNALS * 3);
  const sigStrengths = new Float32Array(MAX_SIGNALS);
  const sigGeo = new THREE.BufferGeometry();
  sigGeo.setAttribute('position', new THREE.BufferAttribute(sigPositions, 3));
  sigGeo.setAttribute('aStrength', new THREE.BufferAttribute(sigStrengths, 1));

  const sigUniforms = {
    uPixelRatio: { value: 1 },
    uColorPrimary: { value: new THREE.Color(0x68e5f1) },
    uColorAccent: { value: new THREE.Color(0xae5eff) },
    uDay: { value: 0 },
  };
  const sigMat = new THREE.ShaderMaterial({
    vertexShader: signalVert,
    fragmentShader: signalFrag,
    uniforms: sigUniforms,
    transparent: true,
    depthWrite: false,
  });
  const sigPoints = new THREE.Points(sigGeo, sigMat);
  group.add(sigPoints);

  scene.add(group);

  const primaryCol = new THREE.Color(0x68e5f1);
  const accentCol = new THREE.Color(0xae5eff);
  const pulses: SignalPacket[] = [];

  function spawnWave(layer: number, sources?: number[]): void {
    if (layer >= ARCH.length - 1) return;
    const srcLen = ARCH[layer];
    const dstLen = ARCH[layer + 1];
    const chosen =
      sources ?? Array.from({ length: srcLen }, (_, idx) => idx).filter((_, i) => i % 2 === 0 || srcLen <= 4);

    for (const s of chosen) {
      activations[layer][s] = 1;
      for (let d = 0; d < dstLen; d += 1) {
        if (pulses.length >= MAX_SIGNALS) break;
        if ((s * 3 + d + layer) % 2 === 0) {
          pulses.push({
            layer,
            fromIdx: s,
            toIdx: d,
            progress: 0,
            strength: (s + d) % 3 === 0 ? 1.0 : 0.35,
          });
        }
      }
    }
  }

  let paused = motion.matches;
  let visible = false;
  let frame = 0;
  let last = performance.now();
  let elapsed = 0;
  let autoTimer = 0;
  let scroll = 0.5;
  let px = 0;
  let py = 0;

  function updateSignals(dt: number): void {
    if (!paused) {
      autoTimer += dt;
      if (autoTimer > 1.95) {
        autoTimer = 0;
        spawnWave(0);
      }

      for (let l = 0; l < activations.length; l += 1) {
        for (let n = 0; n < activations[l].length; n += 1) {
          activations[l][n] = Math.max(0.16, activations[l][n] - dt * 0.9);
        }
      }

      const hits = new Map<number, Set<number>>();
      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        const ps = pulses[i];
        ps.progress += dt * 1.9;
        if (ps.progress >= 1) {
          const nextL = ps.layer + 1;
          activations[nextL][ps.toIdx] = 1;
          if (nextL < ARCH.length - 1) {
            if (!hits.has(nextL)) hits.set(nextL, new Set());
            hits.get(nextL)?.add(ps.toIdx);
          }
          pulses.splice(i, 1);
        }
      }
      for (const [nextL, set] of hits.entries()) {
        spawnWave(nextL, Array.from(set).slice(0, 3));
      }
    }

    for (let l = 0; l < neuronMeshes.length; l += 1) {
      for (let n = 0; n < neuronMeshes[l].length; n += 1) {
        const act = activations[l][n];
        const mesh = neuronMeshes[l][n];
        const halo = haloMeshes[l][n];
        const mMat = mesh.material as THREE.MeshBasicMaterial;
        const hMat = halo.material as THREE.MeshBasicMaterial;
        mesh.scale.setScalar(0.85 + act * 0.72);
        halo.scale.setScalar(0.75 + act * 0.95);
        mMat.color.copy(primaryCol).lerp(accentCol, act);
        hMat.color.copy(primaryCol).lerp(accentCol, act);
        hMat.opacity = 0.08 + act * 0.28;
      }
    }

    let activeCount = 0;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < MAX_SIGNALS; i += 1) {
      const ps = pulses[i];
      const i3 = i * 3;
      if (ps) {
        const a = layerPositions[ps.layer]?.[ps.fromIdx];
        const b = layerPositions[ps.layer + 1]?.[ps.toIdx];
        if (a && b) {
          tmp.lerpVectors(a, b, ps.progress);
          sigPositions[i3] = tmp.x;
          sigPositions[i3 + 1] = tmp.y;
          sigPositions[i3 + 2] = tmp.z;
          sigStrengths[i] = ps.strength;
          activeCount = i + 1;
          continue;
        }
      }
      sigPositions[i3] = 0;
      sigPositions[i3 + 1] = 0;
      sigPositions[i3 + 2] = 9999;
      sigStrengths[i] = 0;
    }

    sigGeo.setDrawRange(0, activeCount);
    (sigGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (sigGeo.attributes.aStrength as THREE.BufferAttribute).needsUpdate = true;
  }

  function draw(now: number): void {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) elapsed += dt;

    updateSignals(dt);

    const drift = motion.matches ? 0.5 : tramo(0.08, 0.92, scroll);
    const ease = paused ? 1 : 1 - Math.exp(-dt * 4);
    const targetY = (drift - 0.5) * 1.35 + Math.sin(elapsed * 0.35) * 0.14 + px * 0.45;
    const targetX = py * 0.28 + Math.cos(elapsed * 0.28) * 0.08;
    group.rotation.y += (targetY - group.rotation.y) * ease;
    group.rotation.x += (targetX - group.rotation.x) * ease;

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
    sigUniforms.uPixelRatio.value = dpr;
    if (visible) renderer.render(scene, camera);
  }

  function applyTheme(): void {
    const day = document.documentElement.dataset.atmosfera === 'day';
    sigUniforms.uDay.value = day ? 1 : 0;
    if (day) {
      primaryCol.set(0x005f89);
      accentCol.set(0xc74f1c);
      synMat.color.set(0x1a4f87);
      synMat.opacity = 0.24;
      sigMat.blending = THREE.NormalBlending;
    } else {
      primaryCol.set(0x68e5f1);
      accentCol.set(0xae5eff);
      synMat.color.set(0x8be5ff);
      synMat.opacity = 0.22;
      sigMat.blending = THREE.AdditiveBlending;
    }
    sigUniforms.uColorPrimary.value.copy(primaryCol);
    sigUniforms.uColorAccent.value.copy(accentCol);
    updateSignals(0);
    if (visible) renderer.render(scene, camera);
  }

  recorrido(
    section,
    (p) => {
      scroll = p;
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

  stage.addEventListener('pointerdown', () => {
    spawnWave(0);
    requestDraw();
  });

  if (fireBtn) {
    fireBtn.hidden = false;
    fireBtn.addEventListener('click', () => {
      spawnWave(0);
      requestDraw();
    });
  }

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

  spawnWave(0);
  applyTheme();
  resize();
  stage.classList.add('ready');
}
