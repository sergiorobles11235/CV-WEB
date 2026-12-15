import { alignInitialLabLink, conectarLaboratorio } from './laboratorioLorenz';
import { limitar, tramo } from './recorrido';
import type { createFondo3D } from './fondo3d';

export function initFondo() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-fondo]');
  const button = document.querySelector<HTMLButtonElement>('[data-fondo-toggle]');
  const region = document.querySelector<HTMLElement>('#laboratorio.lorenz');
  if (!canvas || !button || !region) return;
  const root = document.documentElement;
  const next = document.querySelector('#red');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 900px) and (pointer: fine)');
  const lab = conectarLaboratorio(region, queue);
  root.classList.add('has-fondo');
  let engine: ReturnType<typeof createFondo3D> | undefined;
  let loading = false;
  let failed = false;
  let frame = 0;
  let lastTime = 0;
  let phase = 0;
  let pitch = 0;
  let pointerPitch = 0;
  let stopped = false;
  try {
    stopped = localStorage.getItem('cv-fondo') === 'paused';
  } catch {}

  function syncButton() {
    const label = stopped ? 'Reanudar animación de fondo' : 'Pausar animación de fondo';
    button!.hidden = !engine || reduced.matches || failed;
    button!.setAttribute('aria-label', label);
    button!.title = label;
    button!.dataset.paused = String(stopped);
  }

  function draw(now: number) {
    frame = 0;
    if (!engine || failed || reduced.matches || document.hidden) return;
    const box = lab.region.getBoundingClientRect();
    const length = Math.max(1, box.height - lab.stage.offsetHeight);
    const progress = limitar(-box.top / length);
    const enter = 1 - tramo(0, innerHeight * 0.96, box.top);
    const leave = tramo(0, innerHeight * 0.63, box.bottom);
    const focus = enter * leave;
    const pastLab = next ? 1 - tramo(-innerHeight * 0.1, innerHeight * 0.92, next.getBoundingClientRect().top) : 0;
    const ambient = desktop.matches && !stopped && focus > 0.17 && pastLab < 0.9;
    const elapsed = lastTime ? now - lastTime : 0;
    if (ambient && elapsed && elapsed < 27) {
      queue();
      return;
    }
    if (ambient) phase += Math.min(elapsed, 64) / 1000;
    lastTime = now;
    pitch = stopped ? 0 : pitch + (pointerPitch - pitch) * 0.16;
    try {
      const metrics = engine.draw({
        progress,
        ...lab.values(),
        pitch,
        phase,
        focus,
        presence: 0.64 + focus * 0.36 - pastLab * 0.49,
        day: root.dataset.atmosfera === 'day',
      });
      if (focus > 0) lab.update(progress, metrics);
      root.classList.add('fondo-listo');
    } catch (error) {
      fallback(error);
      return;
    }
    if (ambient) queue();
  }

  function queue() {
    if (engine && !frame && !reduced.matches && !document.hidden && !failed)
      frame = requestAnimationFrame(draw);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  }

  function fallback(error: unknown) {
    failed = true;
    stop();
    lab.setMode(false);
    root.classList.remove('fondo-listo');
    syncButton();
    console.warn('Vista fija de Lorenz activa', error);
  }

  function ensureRenderer() {
    if (loading || engine || failed || reduced.matches) return;
    loading = true;
    import('./fondo3d').then(({ createFondo3D }) => {
      engine = createFondo3D(canvas!);
      resize();
      syncPreference();
      alignInitialLabLink(lab.region);
    }).catch(fallback);
  }

  function resize() {
    const box = canvas!.getBoundingClientRect();
    engine?.resize(box.width, box.height);
    queue();
  }

  function syncPreference() {
    stop();
    if (reduced.matches) {
      root.classList.remove('fondo-listo');
      lab.setMode(false);
    } else {
      ensureRenderer();
      lab.setMode(Boolean(engine && !failed));
      queue();
    }
    syncButton();
  }

  button.addEventListener('click', () => {
    stopped = !stopped;
    try {
      localStorage.setItem('cv-fondo', stopped ? 'paused' : 'playing');
    } catch {}
    syncButton();
    lastTime = 0;
    queue();
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    fallback('El navegador suspendió WebGL');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    engine?.dispose();
    engine = undefined;
    loading = false;
    failed = false;
    syncPreference();
  });
  lab.region.addEventListener('pointermove', (event) => {
    if (!desktop.matches || stopped) return;
    pointerPitch = (0.5 - event.clientY / innerHeight) * 0.17;
    queue();
  }, { passive: true });
  lab.region.addEventListener('pointerleave', () => {
    pointerPitch = 0;
    queue();
  });
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', queue);
  window.addEventListener('cv:atmosfera-change', queue);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else queue();
  });
  if (reduced.addEventListener) reduced.addEventListener('change', syncPreference);
  else reduced.addListener(syncPreference);
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(document.body);
  syncPreference();
}
