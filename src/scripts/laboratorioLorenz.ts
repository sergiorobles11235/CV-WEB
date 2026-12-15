type Point = readonly [number, number, number];
export type LorenzMetrics = { time: number; separation: number; point: Point };
const stages = [
  [0, 'Condiciones iniciales'],
  [0.23, 'Trayectorias'],
  [0.48, 'Separación de las partículas'],
  [0.74, 'El atractor en tres dimensiones'],
] as const;
const precision = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function conectarLaboratorio(region: HTMLElement, invalidate: () => void) {
  const map = region.querySelector<HTMLElement>('.lorenz-map')!;
  const stage = region.querySelector<HTMLElement>('[data-stage]')!;
  const slider = region.querySelector<HTMLInputElement>('#lorenz-initial')!;
  const output = region.querySelector<HTMLOutputElement>('output')!;
  const controls = region.querySelector<HTMLFieldSetElement>('[data-lorenz-controls]')!;
  const state = region.querySelector<HTMLElement>('[data-lorenz-state]')!;
  const time = region.querySelector<HTMLElement>('[data-lorenz-time]')!;
  const separation = region.querySelector<HTMLElement>('[data-lorenz-gap]')!;
  const position = region.querySelector<HTMLElement>('[data-lorenz-position]')!;
  let gap = 0.001;
  let turn = 0;
  let pointer: { id: number; x: number } | undefined;
  let activeStage = -1;
  let ready = false;

  function changeGap() {
    const exponent = Number(slider.value);
    gap = 10 ** exponent;
    const value = gap.toFixed(-exponent);
    output.value = value;
    slider.setAttribute('aria-valuetext', value + ' unidades');
    invalidate();
  }

  slider.addEventListener('input', changeGap);
  for (const button of region.querySelectorAll<HTMLButtonElement>('[data-lorenz-turn]')) {
    button.addEventListener('click', () => {
      turn += Number(button.dataset.lorenzTurn) * 0.27;
      invalidate();
    });
  }
  region.querySelector('[data-lorenz-reset]')?.addEventListener('click', () => {
    slider.value = '-3';
    turn = 0;
    changeGap();
  });
  map.addEventListener('pointerdown', (event) => {
    if (!ready || !event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX };
    map.setPointerCapture(event.pointerId);
    map.classList.add('is-dragging');
  });
  map.addEventListener('pointermove', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    turn += (event.clientX - pointer.x) * 0.01;
    pointer.x = event.clientX;
    invalidate();
  });
  function stopDrag(event: PointerEvent) {
    if (pointer?.id !== event.pointerId) return;
    pointer = undefined;
    map.classList.remove('is-dragging');
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    map.addEventListener(event, stopDrag);

  function setMode(active: boolean) {
    ready = active;
    controls.hidden = !active;
    region.classList.toggle('lorenz-ready', active);
    region.classList.toggle('lorenz-running', active);
  }

  function update(progress: number, metrics: LorenzMetrics) {
    let index = 0;
    while (index < stages.length - 1 && progress >= stages[index + 1][0]) index++;
    if (activeStage !== index) {
      state.textContent = stages[index][1];
      activeStage = index;
    }
    region.style.setProperty('--lorenz-progress', String(progress));
    time.textContent = precision.format(metrics.time);
    separation.textContent = metrics.separation.toPrecision(3);
    position.textContent = metrics.point.map((n) => precision.format(n)).join(' · ');
  }

  return { region, stage, update, setMode, values: () => ({ gap, turn }) };
}

export function alignInitialLabLink(region: HTMLElement) {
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
