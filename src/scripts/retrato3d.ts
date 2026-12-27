import { limitar, recorrido, tramo } from './recorrido';

interface CloudController {
  render: (cloudProgress: number, cursorX: number, cursorY: number) => void;
  resize: () => void;
  dispose: () => void;
}

const MAX_SCROLL_YAW_RAD = (35 * Math.PI) / 180;

const STAGE_CAPTIONS = [
  'Desliza para pasar del retrato al mapa de profundidad y la nube de puntos en 3D.',
  'Profundidad relativa en viridis: tonos claros indican zonas más cercanas a la cámara.',
  'Nube 3D en escala viridis: gira con el scroll y sigue ligeramente el cursor.',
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

  const grid = compact ? 132 : 192;
  const rgbData = sampleImageData(rgbImg, grid);
  const depthData = sampleImageData(depthImg, grid);
  const viridisData = sampleImageData(viridisImg, grid);

  const depthAt = (x: number, y: number) => depthData[(y * grid + x) * 4] / 255;

  const smoothForegroundDepth = (x: number, y: number) => {
    const center = depthAt(x, y);
    let sum = center * 4;
    let weight = 4;
    for (let dy = -1; dy <= 1; dy++) {
      const ny = y + dy;
      if (ny < 0 || ny >= grid) continue;
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        if (nx < 0 || nx >= grid) continue;
        const nd = depthAt(nx, ny);
        if (nd >= 0.34) {
          sum += nd;
          weight += 1;
        }
      }
    }
    return sum / weight;
  };

  const positions: number[] = [];
  const colors: number[] = [];
  const scales: number[] = [];
  const glows: number[] = [];

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const d = depthAt(x, y);
      const isForeground = d >= 0.34;
      if (!isForeground && (x + y) % 3 !== 0) continue;

      // Filtrar solo saltos extremos de profundidad para evitar cortinas sin abrir muescas en el rostro
      const gx = x > 0 && x < grid - 1 ? Math.abs(depthAt(x + 1, y) - depthAt(x - 1, y)) : 0;
      const gy = y > 0 && y < grid - 1 ? Math.abs(depthAt(x, y + 1) - depthAt(x, y - 1)) : 0;
      if (isForeground && gx + gy > 0.42) continue;

      const u = x / (grid - 1) - 0.5;
      const v = 0.5 - y / (grid - 1);
      const px = u * 1.78;
      const py = v * 1.78;

      // Compresion suave de profundidad: relieve 3D claro y silueta continua al girar 35°
      const dSmooth = isForeground ? smoothForegroundDepth(x, y) : d;
      const dNorm = Math.pow(Math.max(0, dSmooth), 0.82);
      const pz = isForeground ? (dNorm - 0.5) * 0.62 : -0.34 + d * 0.14;

      const idx = (y * grid + x) * 4;
      const rr = rgbData[idx] / 255;
      const rg = rgbData[idx + 1] / 255;
      const rb = rgbData[idx + 2] / 255;
      const lum = 0.299 * rr + 0.587 * rg + 0.114 * rb;

      const vr = viridisData[idx] / 255;
      const vg = viridisData[idx + 1] / 255;
      const vb = viridisData[idx + 2] / 255;

      if (isForeground) {
        // Color viridis segun profundidad modulado por luminancia facial para mantener rasgos legibles
        const detail = Math.min(1.42, Math.max(0.28, 0.34 + Math.pow(lum, 0.92) * 1.18));
        const lift = Math.max(0, dSmooth - 0.54) * 0.24;
        positions.push(px, py, pz);
        colors.push(
          Math.min(1, vr * detail + lift * 0.65),
          Math.min(1, vg * detail + lift * 0.85),
          Math.min(1, vb * detail + lift * 0.35),
        );
        scales.push(0.95 + Math.min(0.45, lum * 0.42));
        glows.push(Math.min(1, 0.35 + lum * 0.65));
      } else {
        // Fondo disperso en violeta viridis profundo para acentuar el volumen 3D
        const radial = Math.hypot(u * 1.45, v * 1.38);
        if (radial > 0.72) continue;
        positions.push(px, py, pz);
        colors.push(vr * 0.42, vg * 0.42, vb * 0.46);
        scales.push(0.58);
        glows.push(0.15);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('aScale', new THREE.Float32BufferAttribute(scales, 1));
  geometry.setAttribute('aGlow', new THREE.Float32BufferAttribute(glows, 1));

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uPointSize: { value: (compact ? 4.4 : 4.2) * dpr },
      uDepthMix: { value: 1.0 },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aScale;
      attribute float aGlow;
      uniform float uPointSize;
      uniform float uDepthMix;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vGlow;
      void main() {
        vec3 p = position;
        p.z *= uDepthMix;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(uPointSize * aScale * (2.65 / max(-mvPosition.z, 0.6)), 1.6, 12.0);
        vColor = aColor;
        vAlpha = aScale < 0.7 ? 0.38 : 0.96;
        vGlow = aGlow;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      varying float vGlow;
      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float core = exp(-dist * dist * 16.0) * 0.32 * vGlow;
        float soft = smoothstep(0.5, 0.08, dist);
        vec3 col = clamp(vColor + vec3(core), 0.0, 1.0);
        gl_FragColor = vec4(col, soft * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: true,
  });

  const points = new THREE.Points(geometry, material);
  const scene = new THREE.Scene();
  scene.add(points);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 12);
  camera.position.set(0, 0.02, 2.72);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'default',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(dpr);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const side = Math.max(1, Math.round(Math.min(rect.width || 560, rect.height || 560)));
    renderer.setSize(side, side, false);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  }

  resize();

  function render(cloudProgress: number, cursorX: number, cursorY: number) {
    const t = limitar(cloudProgress);
    const scrollYaw = t * MAX_SCROLL_YAW_RAD;
    const scrollPitch = Math.sin(t * Math.PI) * 0.06;
    const pointerYaw = cursorX * 0.11;
    const pointerPitch = -cursorY * 0.07;

    points.rotation.y = scrollYaw + pointerYaw;
    points.rotation.x = scrollPitch + pointerPitch;
    material.uniforms.uDepthMix.value = 0.28 + 0.72 * t;
    camera.position.z = 2.76 - 0.18 * t;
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
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  let controller: CloudController | null = null;
  let loading = false;
  let failed = false;
  let inView = true;
  let reading = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let target = 0;
  let displayed = 0;
  let targetCursorX = 0;
  let targetCursorY = 0;
  let cursorX = 0;
  let cursorY = 0;
  let activeStep = -1;
  let raf = 0;

  function stopLoop() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function setStepUI(p: number) {
    const step = p < 0.32 ? 0 : p < 0.56 ? 1 : 2;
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

    const dx = targetCursorX - cursorX;
    const dy = targetCursorY - cursorY;
    cursorX = Math.abs(dx) < 0.002 ? targetCursorX : cursorX + dx * 0.14;
    cursorY = Math.abs(dy) < 0.002 ? targetCursorY : cursorY + dy * 0.14;

    const depthReveal = tramo(0.14, 0.42, displayed);
    const cloudReveal = controller ? tramo(0.48, 0.68, displayed) : 0;
    frame!.style.setProperty('--depth-reveal', depthReveal.toFixed(4));
    frame!.style.setProperty('--cloud-reveal', cloudReveal.toFixed(4));
    if (controller && displayed > 0.42) {
      controller.render(tramo(0.50, 1.0, displayed), cursorX, cursorY);
    }
    if (displayed !== target || cursorX !== targetCursorX || cursorY !== targetCursorY) {
      raf = requestAnimationFrame(tick);
    }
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
        controller.render(tramo(0.50, 1.0, displayed), cursorX, cursorY);
        schedule();
      })
      .catch(() => {
        failed = true;
        section!.classList.add('reading');
        stopLoop();
      });
  }

  if (finePointer) {
    section.addEventListener(
      'pointermove',
      (e) => {
        if (reading || !inView) return;
        const rect = section.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetCursorX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
        targetCursorY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
        if (displayed > 0.45) schedule();
      },
      { passive: true },
    );
    section.addEventListener('pointerleave', () => {
      targetCursorX = 0;
      targetCursorY = 0;
      if (displayed > 0.45) schedule();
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
    if (progress > 0.1) ensureCloud();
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

  if (!reading && 'requestIdleCallback' in window) {
    (
      window as Window & {
        requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void;
      }
    ).requestIdleCallback(
      () => {
        if (inView && !reading) ensureCloud();
      },
      { timeout: 1500 },
    );
  }
}
