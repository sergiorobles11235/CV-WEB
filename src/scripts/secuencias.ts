import { recorrido, tramo } from './recorrido';

type Draw = (progress: number) => void;
const scenes: Record<string, (ctx: CanvasRenderingContext2D) => Promise<Draw>> = {
  red: async (ctx) => (await import('./visionNeuronal')).crearVisionNeuronal(ctx),
  tesis: async (ctx) => (await import('./terreno')).createFilm(ctx),
};

// El escenario inmersivo ya calcula el avance de la cámara. No crea un segundo bucle.
export function visorTesis(figure: HTMLElement) {
  const canvas = figure.querySelector('canvas')!;
  const labels = [...figure.querySelectorAll<HTMLElement>('[data-at]')];
  let target = 0;
  let previous = -1;
  let draw: Draw | undefined;
  let requested = false;
  function render() {
    if (!draw || target === previous || document.hidden) return;
    const index = labels.findLastIndex(label => Number(label.dataset.at) <= target);
    labels.forEach((label, i) => { label.hidden = i !== index; });
    canvas.setAttribute('aria-label', 'Simulación de aterrizaje · ' + labels[index].textContent);
    draw(target);
    previous = target;
  }
  document.addEventListener('visibilitychange', render);
  return (progress: number) => {
    target = progress;
    if (requested) return render();
    requested = true;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) { figure.hidden = true; return; }
    scenes.tesis(ctx).then(paint => {
      draw = paint;
      render();
    }).catch(error => {
      figure.hidden = true;
      console.warn('La tesis sigue disponible en texto.', error);
    });
  };
}

function mount(section: HTMLElement) {
  if (section.dataset.mounted === 'true') return;
  const scene = scenes[section.dataset.sequence ?? ''];
  const canvas = section.querySelector('canvas');
  const ctx = canvas?.getContext('2d', { alpha: false });
  if (!scene || !canvas || !ctx) return;
  section.dataset.mounted = 'true';

  const shots = [...section.querySelectorAll<HTMLElement>('[data-shot]')];
  const starts = shots.map((shot) => Number(shot.dataset.start));
  const markers = [...section.querySelectorAll<HTMLElement>('.film-timeline span')];
  const label = section.querySelector<HTMLElement>('.film-label')!;
  let paint: Draw | undefined;
  let loading = false;
  let failed = false;
  let near = false;
  let reading = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let target = 0;
  let displayed = 0;
  let active = -1;
  let raf = 0;

  function cancel() {
    cancelAnimationFrame(raf);
    raf = 0;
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
    if (!near || reading || failed || loading || paint) return;
    loading = true;
    scene(ctx!).then((draw) => {
      paint = draw;
      displayed = target;
      schedule();
    }).catch((error: unknown) => {
      failed = true;
      section.classList.remove('running');
      for (const shot of shots) shot.removeAttribute('aria-hidden');
      console.warn('Se mantiene disponible la secuencia en texto', error);
    });
  }

  section.classList.add('running');
  section.classList.toggle('reading', reading);
  recorrido(section, (progress, reduced) => {
    if (failed) return;
    if (reading !== reduced) {
      reading = reduced;
      section.classList.toggle('reading', reduced);
      active = -1;
      if (reduced) {
        cancel();
        for (const shot of shots) shot.removeAttribute('aria-hidden');
        return;
      }
    }
    if (reduced) return;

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
