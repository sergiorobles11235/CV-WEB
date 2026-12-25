import { recorrido, tramo } from './recorrido';

type Draw = (progress: number) => void;
const scenes: Record<string, (ctx: CanvasRenderingContext2D) => Promise<Draw>> = {
  red: async (ctx) => (await import('./visionNeuronal')).crearVisionNeuronal(ctx),
  tesis: async (ctx) => (await import('./terreno')).createFilm(ctx),
};

function mount(section: HTMLElement) {
  if (section.dataset.mounted === 'true') return;
  const scene = scenes[section.dataset.sequence ?? ''];
  const canvas = section.querySelector('canvas');
  const ctx = canvas?.getContext('2d', { alpha: false });
  const toggle = section.querySelector<HTMLButtonElement>('[data-reading-toggle]');
  const label = section.querySelector<HTMLElement>('.film-label');
  if (!scene || !canvas || !ctx || !toggle || !label) return;
  section.dataset.mounted = 'true';

  const shots = [...section.querySelectorAll<HTMLElement>('[data-shot]')];
  const starts = shots.map((shot) => Number(shot.dataset.start));
  const markers = [...section.querySelectorAll<HTMLElement>('.film-timeline span')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 460px) and (max-height: 630px), (max-height: 410px)');
  let paint: Draw | undefined;
  let loading = false;
  let failed = false;
  let near = false;
  let reading = true;
  let readingRequested = false;
  let target = 0;
  let displayed = 0;
  let active = -1;
  let raf = 0;

  function cancel() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function syncReading() {
    const forced = reduced.matches || compact.matches || failed;
    reading = forced || readingRequested;
    toggle!.hidden = forced;
    toggle!.setAttribute('aria-pressed', String(reading));
    section.classList.toggle('running', !reading);
    active = -1;
    if (reading) {
      cancel();
      for (const shot of shots) shot.removeAttribute('aria-hidden');
    }
  }

  function animate() {
    raf = 0;
    const distance = target - displayed;
    displayed = Math.abs(distance) < 0.0006 ? target : displayed + distance * 0.29;
    paint?.(displayed);
    if (displayed !== target) schedule();
  }

  function schedule() {
    if (near && paint && !reading && !document.hidden && !raf)
      raf = requestAnimationFrame(animate);
  }

  function load() {
    if (!near || reading || loading || paint) return;
    loading = true;
    scene(ctx!).then((draw) => {
      paint = draw;
      displayed = target;
      schedule();
    }).catch((error: unknown) => {
      failed = true;
      syncReading();
      console.warn('Se mantiene disponible la secuencia en texto', error);
    });
  }

  syncReading();
  const refresh = recorrido(section, (progress) => {
    if (reading) return;

    target = progress;
    const index = Math.max(0, starts.findLastIndex((start) => progress >= start));
    if (active !== index) {
      active = index;
      shots.forEach((shot, i) => shot.setAttribute('aria-hidden', String(i !== index)));
      markers.forEach((marker, i) => marker.classList.toggle('active', i === index));
      label.textContent = markers[index].textContent;
      canvas.setAttribute('aria-label', shots[index].querySelector('h2')!.textContent ?? '');
    }
    markers.forEach((marker, i) => marker.style.setProperty(
      '--fill', String(tramo(starts[i], starts[i + 1] ?? 1, progress)),
    ));
    load();
    schedule();
  });

  for (const preference of [reduced, compact]) {
    preference.addEventListener('change', () => {
      syncReading();
      refresh();
    });
  }
  toggle.addEventListener('click', () => {
    readingRequested = !readingRequested;
    syncReading();
    section.scrollIntoView({ behavior: 'instant' });
    refresh();
  });

  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near) {
      displayed = target;
      load();
      schedule();
    } else cancel();
  }, { rootMargin: '500px' }).observe(section);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel();
    else schedule();
  });
}

export function initSecuencias() {
  document.querySelectorAll<HTMLElement>('[data-sequence]').forEach(mount);
}
