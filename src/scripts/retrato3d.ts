import { limitar, recorrido, tramo } from './recorrido';

interface CloudController {
  render: (cloudProgress: number) => void;
  resize: () => void;
  dispose: () => void;
}

const STAGE_CAPTIONS = [
  'Desliza para pasar del retrato al mapa de profundidad y la nube de puntos en 3D.',
  'Profundidad relativa en viridis: tonos claros indican zonas más cercanas a la cámara.',
  'Nube de puntos 3D generada en el navegador a partir del mapa precalculado.',
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar imagen: ${src}`));
    img.src = src;
  });
}

function sampleImageData(img: HTMLImageElement, size: number): Uint8ClampedArray {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D no disponible');
  ctx.drawImage(img, 0, 0, size, size);
  return ctx.getImageData(0, 0, size, size).data;
}

async function createPointCloud(
  canvas: HTMLCanvasElement,
  rgbSrc: string,
  depthSrc: string,
  viridisSrc: string,
  compact: boolean,
): Promise<CloudController> {
  const [THREE, rgbImg, depthImg, viridisImg] = await Promise.all([
    import('three'),
    loadImage(rgbSrc),
    loadImage(depthSrc),
    loadImage(viridisSrc),
  ]);

  const grid = compact ? 128 : 180;
  const rgbData = sampleImageData(rgbImg, grid);
  const depthData = sampleImageData(depthImg, grid);
  const viridisData = sampleImageData(viridisImg, grid);

  const depthAt = (x: number, y: number) => depthData[(y * grid + x) * 4] / 255;

  const positions: number[] = [];
  const colors: number[] = [];
  const scales: number[] = [];

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const d = depthAt(x, y);
      const isForeground = d >= 0.34;
      if (!isForeground && (x + y) % 2 !== 0) continue;

      // Evitar cortinas flotantes en saltos bruscos de profundidad
      const gx = x > 0 && x < grid - 1 ? Math.abs(depthAt(x + 1, y) - depthAt(x - 1, y)) : 0;
      const gy = y > 0 && y < grid - 1 ? Math.abs(depthAt(x, y + 1) - depthAt(x, y - 1)) : 0;
      if (isForeground && gx + gy > 0.24) continue;

      const u = x / (grid - 1) - 0.5;
      const v = 0.5 - y / (grid - 1);
      const px = u * 1.72;
      const py = v * 1.72;
      // Relieve suave para preservar rasgos faciales (rostro ~0.68-0.78, torso ~0.85-0.98)
      const pz = isForeground ? (d - 0.62) * 0.34 : -0.18 + d * 0.08;

      const idx = (y * grid + x) * 4;
      const rr = rgbData[idx] / 255;
      const rg = rgbData[idx + 1] / 255;
      const rb = rgbData[idx + 2] / 255;

      const vr = viridisData[idx] / 255;
      const vg = viridisData[idx + 1] / 255;
      const vb = viridisData[idx + 2] / 255;

      if (isForeground) {
        positions.push(px, py, pz);
        colors.push(
          Math.min(1, (rr * 0.82 + vr * 0.18) * 1.16 + 0.04),
          Math.min(1, (rg * 0.82 + vg * 0.18) * 1.16 + 0.04),
          Math.min(1, (rb * 0.82 + vb * 0.18) * 1.16 + 0.04),
        );
        scales.push(1.0);
      } else {
        positions.push(px, py, pz);
        colors.push(vr * 0.52, vg * 0.52, vb * 0.52);
        scales.push(0.65);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('aScale', new THREE.Float32BufferAttribute(scales, 1));

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uPointSize: { value: (compact ? 4.2 : 3.9) * dpr },
      uDepthMix: { value: 1.0 },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aScale;
      uniform float uPointSize;
      uniform float uDepthMix;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.z *= uDepthMix;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(uPointSize * aScale * (2.6 / max(-mvPosition.z, 0.5)), 1.5, 11.0);
        vColor = aColor;
        vAlpha = aScale < 0.8 ? 0.48 : 0.98;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float soft = smoothstep(0.5, 0.12, dist);
        gl_FragColor = vec4(vColor, soft * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: true,
  });

  const points = new THREE.Points(geometry, material);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#120a1f');
  scene.add(points);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 10);
  camera.position.set(0, 0.02, 2.52);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'default',
  });
  renderer.setPixelRatio(dpr);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const side = Math.max(1, Math.round(Math.min(rect.width || 480, rect.height || 480)));
    renderer.setSize(side, side, false);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  }

  resize();

  function render(cloudProgress: number) {
    const t = limitar(cloudProgress);
    // Rotacion acotada (+/-12 deg en yaw) para mantener el rostro siempre reconocible
    const yaw = (t - 0.35) * 0.31;
    const pitch = Math.sin(t * Math.PI) * 0.055;
    points.rotation.y = Math.max(-0.21, Math.min(0.21, yaw));
    points.rotation.x = pitch;
    material.uniforms.uDepthMix.value = 0.35 + 0.65 * t;
    camera.position.z = 2.52 - 0.12 * t;
    renderer.render(scene, camera);
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  }

  return { render, resize, dispose };
}

export function initRetrato3D() {
  const section = document.querySelector<HTMLElement>('[data-portada]');
  if (!section || section.dataset.mounted === 'true') return;
  const frame = section.querySelector<HTMLElement>('[data-retrato-frame]');
  const canvas = section.querySelector<HTMLCanvasElement>('[data-retrato-canvas]');
  const fill = section.querySelector<HTMLElement>('[data-stage-fill]');
  const caption = section.querySelector<HTMLElement>('[data-stage-caption]');
  const pills = [...section.querySelectorAll<HTMLElement>('[data-step]')];
  if (!frame || !canvas) return;
  section.dataset.mounted = 'true';

  const rgbSrc = canvas.dataset.rgb ?? '';
  const depthSrc = canvas.dataset.depth ?? '';
  const viridisSrc = canvas.dataset.viridis ?? '';
  const compact = matchMedia('(max-width: 900px), (pointer: coarse)').matches;

  let controller: CloudController | null = null;
  let loading = false;
  let failed = false;
  let inView = true;
  let reading = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let target = 0;
  let displayed = 0;
  let activeStep = -1;
  let raf = 0;

  function stopLoop() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function setStepUI(p: number) {
    const step = p < 0.34 ? 0 : p < 0.66 ? 1 : 2;
    if (step !== activeStep) {
      activeStep = step;
      pills.forEach((pill, i) => pill.classList.toggle('is-active', i === step));
      if (caption) caption.textContent = STAGE_CAPTIONS[step];
    }
    section!.style.setProperty('--portada-p', String(limitar(p)));
    if (fill) fill.style.transform = `scaleX(${limitar(p)})`;
  }

  function tick() {
    raf = 0;
    if (!inView || reading || document.hidden) return;
    const dist = target - displayed;
    displayed = Math.abs(dist) < 0.001 ? target : displayed + dist * 0.28;

    const depthReveal = tramo(0.14, 0.42, displayed);
    const cloudReveal = controller ? tramo(0.56, 0.78, displayed) : 0;
    frame!.style.setProperty('--depth-reveal', depthReveal.toFixed(4));
    frame!.style.setProperty('--cloud-reveal', cloudReveal.toFixed(4));
    if (controller && displayed > 0.45) {
      controller.render(tramo(0.56, 1.0, displayed));
    }
    if (displayed !== target) raf = requestAnimationFrame(tick);
  }

  function schedule() {
    if (inView && !reading && !document.hidden && !raf) {
      raf = requestAnimationFrame(tick);
    }
  }

  function ensureCloud() {
    if (controller || loading || failed || reading || !inView) return;
    loading = true;
    createPointCloud(canvas!, rgbSrc, depthSrc, viridisSrc, compact)
      .then((ctrl) => {
        if (reading) {
          ctrl.dispose();
          return;
        }
        controller = ctrl;
        controller.render(tramo(0.56, 1.0, displayed));
        schedule();
      })
      .catch(() => {
        failed = true;
        // Sin WebGL: conservar imagen RGB + mapa viridis estaticos sin bloquear texto
        section!.classList.add('reading');
        stopLoop();
      });
  }

  section.classList.add('running');
  section.classList.toggle('reading', reading);

  recorrido(section, (progress, reduced) => {
    if (failed) return;
    if (reading !== reduced) {
      reading = reduced;
      section.classList.toggle('reading', reduced);
      if (reduced) {
        stopLoop();
        return;
      }
      schedule();
    }
    if (reduced) return;

    target = progress;
    setStepUI(progress);
    if (progress > 0.12) ensureCloud();
    schedule();
  });

  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      if (inView) {
        displayed = target;
        if (controller) controller.resize();
        schedule();
      } else {
        stopLoop();
      }
    },
    { rootMargin: '120px' },
  ).observe(section);

  window.addEventListener('resize', () => {
    controller?.resize();
    schedule();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else schedule();
  });

  // Precarga diferida tras el primer pintado para que la nube este lista antes de llegar al 60%
  if (!reading && 'requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(
      () => {
        if (inView && !reading) ensureCloud();
      },
      { timeout: 1800 },
    );
  }
}
