import { recorrido, tramo } from './recorrido';
import { createFilm } from './terreno';

function initNetworkFallback(network: HTMLElement) {
  const nodes = [...network.querySelectorAll('circle')].map((el, i) => {
    const x = el.cx.baseVal.value,
      y = el.cy.baseVal.value;
    return { el, x, y, z: 32 * Math.sin(2.2 * i + x), layer: Number(el.dataset.layer) };
  });
  const find = (x: number, y: number) => nodes.findIndex((p) => p.x === x && p.y === y);
  const edges = [...network.querySelectorAll('line')].map((el) => ({
    el,
    layer: Number(el.dataset.layer),
    from: find(el.x1.baseVal.value, el.y1.baseVal.value),
    to: find(el.x2.baseVal.value, el.y2.baseVal.value),
  }));
  recorrido(
    network,
    (position, reduced) => {
      const p = reduced ? 0.5 : tramo(0.08, 0.91, position);
      const rad = 1.84 * (p - 0.5);
      const signal = p * 3.9 - 0.45;
      const projection = nodes.map(({ el, x, y, z, layer }) => {
        const cameraDepth = z * Math.cos(rad) + (x - 159) * Math.sin(rad);
        const scale = 880 / (1000 - cameraDepth);
        const a = 160 + scale * ((x - 159) * Math.cos(rad) - z * Math.sin(rad));
        const b = 70 + scale * (y - 70);
        const strength = tramo(0.71, 0, Math.abs(signal - layer));
        el.cx.baseVal.value = a;
        el.cy.baseVal.value = b;
        el.r.baseVal.value = (4.7 + strength * 2.6) * scale;
        el.style.fill = strength > 0.24 ? 'var(--accent)' : 'var(--bg)';
        return [a, b];
      });
      for (const { el, from, to, layer } of edges) {
        [el.x1.baseVal.value, el.y1.baseVal.value] = projection[from];
        [el.x2.baseVal.value, el.y2.baseVal.value] = projection[to];
        el.style.opacity = String(0.13 + 0.6 * tramo(0.8, 0, Math.abs(signal - layer - 0.5)));
      }
    },
    false,
  );
}

function initWavesFallback() {
  const phase = document.querySelector<HTMLInputElement>('#phase');
  if (!phase) return;
  const lines = [...document.querySelectorAll<SVGPathElement>('.wave svg path')];
  const samples = lines.map((_, i) => {
    const y = (i - 21) * 9;
    return Array.from({ length: 174 }, (_, j) => {
      const x = -260 + j * 3,
        a = Math.hypot(x - 105, y),
        b = Math.hypot(x + 105, y);
      return [
        190 + y * 0.72 - (1350 * Math.cos(b / 13)) / (b + 22),
        (1350 * Math.cos(a / 13)) / (a + 22),
        (1350 * Math.sin(a / 13)) / (a + 22),
      ];
    });
  });
  let previous = -1;
  const plot = () => {
    const degrees = +phase.value;
    if (previous === degrees) return;
    previous = degrees;
    const offset = (degrees * Math.PI) / 180,
      c = Math.cos(offset),
      s = Math.sin(offset);
    phase.parentElement!.querySelector('output')!.value = phase.value + '°';
    lines.forEach((path, i) => {
      let d = '';
      samples[i].forEach(([y, a, b], j) => {
        d += (j ? 'L' : 'M') + j * 3 + ' ' + (y - a * c + b * s).toFixed(1);
      });
      path.setAttribute('d', d);
    });
  };
  phase.parentElement!.hidden = false;
  phase.oninput = plot;
  plot();
  recorrido(
    document.querySelector<HTMLElement>('.wave')!,
    (p, reduced) => {
      if (reduced || document.activeElement === phase) return;
      phase.value = String(360 * tramo(0.07, 0.94, p));
      plot();
    },
    false,
  );
}

function observeLazy3D(
  stage: HTMLElement | null,
  canvasSelector: string,
  loader: (stageEl: HTMLElement) => Promise<void>,
  fallback: () => void,
) {
  if (!stage) {
    fallback();
    return;
  }
  const canvas = stage.querySelector<HTMLCanvasElement>(canvasSelector);
  const canWebGL = Boolean(canvas && canvas.getContext('webgl2', { alpha: true, antialias: true }));
  if (!canWebGL) {
    fallback();
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries[0]?.isIntersecting) return;
      io.disconnect();
      loader(stage).catch(() => {
        fallback();
      });
    },
    { rootMargin: '700px' },
  );
  io.observe(stage);
}

export function initVisor() {
  const waveStage = document.querySelector<HTMLElement>('[data-wave-stage]');
  observeLazy3D(
    waveStage,
    '[data-wave-canvas]',
    (el) => import('./laboratorio3d').then(({ mountLaboratorio3D }) => mountLaboratorio3D(el)),
    initWavesFallback,
  );

  const network = document.querySelector<HTMLElement>('[data-network]');
  const networkStage = document.querySelector<HTMLElement>('[data-network-stage]');
  if (network) {
    observeLazy3D(
      networkStage,
      '[data-network-canvas]',
      (el) => import('./red3d').then(({ mountRed3D }) => mountRed3D(el)),
      () => initNetworkFallback(network),
    );
  }

  const film = document.querySelector<HTMLElement>('.film');
  if (!film) return;
  const canvas = film.querySelector('canvas')!;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const steps = [...film.querySelectorAll<HTMLElement>('[data-shot]')];
  const markers = [...film.querySelectorAll<HTMLElement>('.film-timeline span')];
  const label = film.querySelector<HTMLElement>('.film-label')!;
  const boundaries = [0.15, 0.32, 0.51, 0.675, 0.85];
  let paint: ReturnType<typeof createFilm> | undefined;
  let target = 0;
  let displayed = 0;
  let smoothRaf = 0;
  let lastText = -1;
  let nearby = false;

  film.classList.add('running');

  function updateText(p: number) {
    const index = boundaries.filter((b) => p >= b).length;
    if (p === lastText) return;
    lastText = p;
    steps.forEach((shot, i) => {
      const active = index === i;
      shot.setAttribute('aria-hidden', String(!active));
      const start = boundaries[i - 1] ?? -0.08,
        end = boundaries[i] ?? 1.08;
      const amount = tramo(0, 0.032, Math.min(p - start, end - p));
      shot.style.opacity = active ? String(0.88 + 0.12 * amount) : '0';
      shot.style.transform =
        'translateY(' + (p < (start + end) / 2 ? 1 : -1) * 8 * (1 - amount) + 'px)';
      const marker = markers[i];
      marker.classList.toggle('active', active);
      marker.style.setProperty(
        '--fill',
        String(i < index ? 1 : i > index ? 0 : tramo(i ? start : 0, i === 5 ? 1 : end, p)),
      );
    });
    label.textContent = markers[index].textContent;
    canvas.setAttribute(
      'aria-label',
      'Simulación aérea · ' + steps[index].querySelector('h2')!.textContent,
    );
  }

  function stepFilm() {
    smoothRaf = 0;
    const diff = target - displayed;
    if (Math.abs(diff) < 0.0004) {
      displayed = target;
      paint?.(displayed);
      return;
    }
    displayed += diff * 0.22;
    paint?.(displayed);
    smoothRaf = requestAnimationFrame(stepFilm);
  }

  function frame(p: number, reduced: boolean) {
    if (!film?.classList.contains('running')) return;
    film.classList.toggle('reading', reduced);
    if (reduced) {
      if (lastText !== -1) steps.forEach((shot) => shot.removeAttribute('aria-hidden'));
      if (smoothRaf) cancelAnimationFrame(smoothRaf);
      smoothRaf = 0;
      lastText = -1;
      return;
    }
    target = p;
    updateText(p);
    if (nearby) {
      prepareFilm();
      if (!smoothRaf && paint) smoothRaf = requestAnimationFrame(stepFilm);
    }
  }

  function prepareFilm() {
    if (paint || !film?.classList.contains('running') || film.classList.contains('reading')) return;
    try {
      paint = createFilm(ctx!);
      displayed = target;
      paint(displayed);
    } catch (error) {
      film.classList.remove('running');
      steps.forEach((shot) => shot.removeAttribute('aria-hidden'));
      console.warn('Vista de texto activa', error);
    }
  }

  recorrido(film, frame);
  const observer = new IntersectionObserver(
    ([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) {
        prepareFilm();
        if (!smoothRaf && paint && !film.classList.contains('reading')) {
          displayed = target;
          paint(displayed);
        }
      } else if (smoothRaf) {
        cancelAnimationFrame(smoothRaf);
        smoothRaf = 0;
      }
    },
    { rootMargin: '500px' },
  );
  observer.observe(film);
}
