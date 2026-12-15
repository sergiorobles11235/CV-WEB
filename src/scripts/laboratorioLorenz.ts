import { recorrido } from './recorrido';

type Render = (progress: number, gap: number, turn: number) => void;
const stages = [
  [0, 'Condiciones iniciales'],
  [0.23, 'Trayectorias'],
  [0.48, 'Separación de las partículas'],
  [0.74, 'El atractor en tres dimensiones'],
] as const;

export function initLaboratorioLorenz() {
  const section = document.querySelector<HTMLElement>('#laboratorio.lorenz');
  const canvas = section?.querySelector('canvas');
  const slider = section?.querySelector<HTMLInputElement>('#lorenz-initial');
  const output = section?.querySelector('output');
  const controls = section?.querySelector<HTMLFieldSetElement>('[data-lorenz-controls]');
  const state = section?.querySelector<HTMLElement>('[data-lorenz-state]');
  if (!section || !canvas || !slider || !output || !controls || !state) return;
  let context: CanvasRenderingContext2D | null;
  try {
    context = canvas.getContext('2d', { alpha: false });
  } catch {
    return;
  }
  if (!context) return;

  let progress = 0;
  let turn = 0;
  let gap = 0.001;
  let frame = 0;
  let visible = false;
  let drawing: Render | undefined;
  let pointer: { id: number; x: number } | undefined;
  let activeStage = -1;
  let ready = false;
  let failed = false;

  function render() {
    frame = 0;
    if (!drawing || !visible || document.hidden) return;
    try {
      drawing(progress, gap, turn);
      if (!ready) {
        ready = true;
        section!.classList.add('lorenz-ready');
        controls!.hidden = false;
      }
    } catch (error) {
      fail(error);
    }
  }

  function fail(error: unknown) {
    failed = true;
    controls!.hidden = true;
    section!.classList.remove('lorenz-running', 'lorenz-ready');
    console.warn('El laboratorio se mantiene disponible en texto', error);
  }

  function queue() {
    if (visible && drawing && !failed && !frame && !document.hidden)
      frame = requestAnimationFrame(render);
  }

  function changeGap() {
    const exponent = Number(slider!.value);
    gap = 10 ** exponent;
    const value = gap.toFixed(-exponent);
    output!.value = value;
    slider!.setAttribute('aria-valuetext', value + ' unidades');
    queue();
  }

  const region = section;
  const stage = canvas;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  region.classList.toggle('lorenz-running', !motion.matches);
  recorrido(region, (at, reduce) => {
    if (failed) return;
    region.classList.toggle('lorenz-running', !reduce);
    // Reduced-motion mode shows a fixed view. Camera controls remain available.
    progress = reduce ? 0.82 : at;
    let index = 0;
    while (index < stages.length - 1 && progress >= stages[index + 1][0]) index++;
    if (activeStage !== index) {
      activeStage = index;
      state.textContent = stages[index][1];
    }
    region.style.setProperty('--lorenz-progress', String(progress));
    queue();
  });

  slider.addEventListener('input', changeGap);
  for (const button of region.querySelectorAll<HTMLButtonElement>('[data-lorenz-turn]')) {
    button.addEventListener('click', () => {
      turn += Number(button.dataset.lorenzTurn) * 0.24;
      queue();
    });
  }
  region.querySelector('[data-lorenz-reset]')?.addEventListener('click', () => {
    slider.value = '-3';
    turn = 0;
    changeGap();
  });
  stage.addEventListener('pointerdown', (event) => {
    if (!ready || !event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX };
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
  });
  stage.addEventListener('pointermove', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    turn += (event.clientX - pointer.x) * 0.01;
    pointer.x = event.clientX;
    queue();
  });
  function stopDrag(event: PointerEvent) {
    if (pointer?.id !== event.pointerId) return;
    pointer = undefined;
    stage.classList.remove('is-dragging');
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    stage.addEventListener(event, stopDrag);
  stage.addEventListener('contextlost', () => fail('El navegador suspendió el dibujo'));

  let loading = false;
  function load() {
    if (loading || failed) return;
    loading = true;
    import('./lorenz').then(({ crearLorenz }) => {
      drawing = crearLorenz(context!, region);
      queue();
    }).catch(fail);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        load();
        queue();
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }, { rootMargin: '300px' });
    observer.observe(region);
  } else {
    visible = true;
    load();
  }
  document.addEventListener('visibilitychange', queue);
  alignInitialLink(region);

}

function alignInitialLink(region: HTMLElement) {
  const anchor = '#' + region.id;
  if (location.hash !== anchor) return;
  const stop = new AbortController();
  const markInteraction = () => stop.abort();
  for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'hashchange'] as const)
    window.addEventListener(event, markInteraction, { signal: stop.signal, passive: true });

  function align() {
    Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(() => {
      if (stop.signal.aborted || location.hash !== anchor) return;
      stop.abort();
      region.scrollIntoView({ behavior: 'instant' });
    }));
  }

  if (document.readyState === 'complete') align();
  else window.addEventListener('load', align, { once: true, signal: stop.signal });
}
