import { recorrido, tramo } from './recorrido';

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

export function initOndas() {
  const waveStage = document.querySelector<HTMLElement>('[data-wave-stage]');
  observeLazy3D(
    waveStage,
    '[data-wave-canvas]',
    (el) => import('./laboratorio3d').then(({ mountLaboratorio3D }) => mountLaboratorio3D(el)),
    initWavesFallback,
  );

}
