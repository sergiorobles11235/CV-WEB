import { limitar, tramo } from './recorrido';
import { visorTesis } from './secuencias';
import type { montar } from './escenario';

export function iniciar() {
  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('#escenario')!;
  const model = document.querySelector<SVGElement>('.model')!;
  const bar = document.querySelector<HTMLElement>('.avance')!;
  const menu = document.querySelector<HTMLDetailsElement>('#proyectos')!;
  const pause = document.querySelector<HTMLButtonElement>('[data-pausa]')!;
  const stops = [...document.querySelectorAll<HTMLElement>('.parada')].map(section => ({
    section,
    actions: section.querySelector<HTMLElement>('.acciones'),
    media: section.querySelector<HTMLElement>('.medio'),
    word: section.querySelector<HTMLElement>('.palabra')!,
    heading: section.querySelector<HTMLElement>('.encabezado')!,
    notes: [...section.querySelectorAll<HTMLElement>('.nota')],
    link: document.querySelector<HTMLAnchorElement>(`nav a[href="#${section.id}"]`)!,
  }));
  const study = document.querySelector<HTMLElement>('.estudio')!;
  const caption = study.querySelector('figcaption')!;
  const thesis = visorTesis(study);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !root.classList.contains('inmersivo')) thesis(1);
  }).observe(study);
  const nav = document.querySelector('nav')!;
  const lines = [...document.querySelectorAll<SVGGElement>('#enlaces g')].map(group => ({
    group, path: group.querySelector('path')!, dots: group.querySelectorAll('circle'),
  }));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 960px), (max-aspect-ratio: 1/1)');
  const compact = matchMedia('(max-height: 570px), (max-width: 680px) and (max-height: 610px)');
  let engine: ReturnType<typeof montar> | undefined;
  let loading = false, failed = false, paused = false;
  let raf = 0, time = 0, last = 0, dirty = true;
  let active = -1, tilt = 0, journey = 0, step = 0;
  let milestone = 0;
  let width = 0, height = 0, span = 0, center = 0;
  let px = 0, py = 0, radius = 0;
  let anchors: (number[] | null)[] = [];
  let mediaBounds: DOMRect | undefined;
  let starts: number[] = [];

  function projects() {
    if (location.hash === '#proyectos') menu.open = true;
  }
  projects();
  window.addEventListener('hashchange', projects);
  document.addEventListener('click', event => {
    if (!menu.contains(event.target as Node)) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')!.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target as Node)) menu.open = false;
  });

  function measure() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    starts = stops.map(s => s.section.offsetTop);
    starts.push(Math.max(starts.at(-1)! + 1, root.scrollHeight - height));
    engine!.resize(width, height);
    invalidate();
  }

  function compose() {
    const y = scrollY;
    const index = Math.max(0, stops.findLastIndex((_, i) => starts[i] <= y + .5));
    const local = limitar((y - starts[index]) / (starts[index + 1] - starts[index]));
    const final = index === stops.length - 1;
    const mix = final ? 0 : tramo(.68, 1, local);
    journey = index + mix;
    const current = mix > .5 ? index + 1 : index;
    if (current !== active) {
      stops.forEach((s, i) => {
        s.section.classList.toggle('activa', current === i);
        if (current === i) s.link.setAttribute('aria-current','location');
        else s.link.removeAttribute('aria-current');
      });
      active = current;
    }
    bar.style.transform = 'scaleX(' + limitar(y / starts.at(-1)!) + ')';
    const stop = stops[active];
    const progress = final ? local : Math.min(local / .68,1);
    tilt = (progress - .45) * (1 - mix) - .45 * mix;
    const mobile = narrow.matches;
    const connected = mix < .08 || mix > .92;
    const phase = mix > .5 ? 0 : progress;
    stop.word.style.setProperty('--viaje', (tilt * -.17 * width) + 'px');
    stop.word.style.opacity = String(.085 * (1 - Math.sin(mix * Math.PI)));
    const top = stop.heading.offsetTop + stop.heading.offsetHeight + (mobile ? 10 : 15);
    const count = stop.notes.length;
    const path = stop.section.id === 'trayectoria';
    const footer = (stop.actions ?? nav).getBoundingClientRect().top;
    const bottom = (mobile && count ? Math.min(...stop.notes.map(n => n.getBoundingClientRect().top)) : footer) - 12;
    const room = mobile || !count ? width * .9 : width - 2 * stop.notes[0].offsetWidth - 2 * stop.notes[0].offsetLeft;
    const space = Math.max(1, bottom - top);
    span = Math.min(room * (mobile ? 1 : 1.06 - tramo(1,2,journey) * .15), space * 1.21);
    canvas.style.maskImage = `linear-gradient(transparent ${top - 44}px, #000 ${top + 18}px, #000 ${bottom - 4}px, transparent ${bottom + 48}px)`;
    center = (top + bottom) / 2;
    const single = path || mobile;
    const position = phase * count;
    milestone = Math.min(count - 1, Math.floor(position));
    if (path) {
      // La cámara se detiene en cada hito y viaja al siguiente entre notas.
      step = 0;
      for (let i = 1; i < count; i++) step += tramo(i - .43, i + .43, position);
      span = Math.min(width * .96, space * 1.64);
    } else step = active > 5 ? 4 : 0;

    mediaBounds = undefined;
    if (stop.media) {
      const web = stop.section.id === 'web';
      const media = stop.media;
      const available = web ? space * 1.52 : (space - caption.offsetHeight - 14) * 1.49;
      media.style.width = Math.max(1, Math.min(room * .90, available)) + 'px';
      media.style.top = center + 'px';
      mediaBounds = media.getBoundingClientRect();
      if (!web) thesis(phase);
    }

    stop.notes.forEach((note, k) => {
      const show = single ? k === milestone : phase >= k * .235;
      note.classList.toggle('visible', show);
    });
    anchors = lines.map((line, k) => {
      const note = stop.notes[path ? milestone : k];
      const show = connected && (!path || k === 0) && note?.classList.contains('visible');
      line.group.setAttribute('visibility', show ? 'visible' : 'hidden');
      if (!show) return null;
      const rect = note.getBoundingClientRect();
      return mobile ? [rect.left + rect.width/2, rect.top] :
        [k === 1 ? rect.left : rect.right, rect.top + rect.height / 2];
    });
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = last = 0;
  }
  function schedule() {
    if (!raf && engine && root.classList.contains('inmersivo') && !document.hidden)
      raf = requestAnimationFrame(frame);
  }
  function invalidate() { dirty = true; schedule(); }
  function frame(now: number) {
    raf = 0;
    if (!engine || document.hidden) return;
    if (dirty) { compose(); dirty = false; }
    const dt = last ? Math.min(.05, (now - last)/1000) : 0;
    last = now;
    if (!paused) {
      time += dt;
      const r = engine.cursor.z;
      engine.cursor.set(px, height - py, r + (radius - r) * (1 - Math.exp(-dt * 14)));
    }
    try {
      engine.paint(time,journey,tilt,Math.max(span, 1),center,step);
      anchors.forEach((anchor,k) => {
        if (!anchor) return;
        let [x, y] = engine!.project(active, stops[active].section.id === 'trayectoria' ? milestone : k);
        if (mediaBounds) {
          // Mantener los marcadores en el borde visible del marco y fuera de la captura.
          if (narrow.matches) {
            x = width / 2 + Math.max(-width * .2, Math.min(width * .2, (x - width / 2) * .24));
            y = mediaBounds.bottom + 5;
          } else {
            const edge = k === 1 ? mediaBounds.right : mediaBounds.left;
            x = edge + (anchor[0] - edge) * .27;
            y = Math.min(mediaBounds.bottom - 16, Math.max(mediaBounds.top + 16, y));
          }
        }
        const line = lines[k];
        line.path.setAttribute('d',`M${anchor[0]} ${anchor[1]}L${x} ${y}`);
        for (const circle of line.dots) {
          circle.setAttribute('cx', String(x));
          circle.setAttribute('cy', String(y));
        }
        line.dots[0].setAttribute('r', String(10 + 2 * Math.sin(time*4 + k)));
      });
      root.classList.add('lista');
    } catch (error) {
      fallback(error);
      return;
    }
    if (!paused) schedule();
  }

  function fallback(error: unknown) {
    failed = true;
    console.warn('Se muestran las ilustraciones fijas.', error);
    sync();
  }
  function enabled() { return !failed && !reduced.matches && !compact.matches; }
  async function sync() {
    stop();
    if (!enabled()) {
      root.classList.remove('inmersivo','lista');
      pause.hidden = true;
      stops.forEach(({media}) => media?.style.removeProperty('width'));
      if (study.getBoundingClientRect().top < innerHeight) thesis(1);
      stops.forEach(s=>s.link.removeAttribute('aria-current'));
      active = -1;
      bar.style.transform = 'scaleX(0)';
      return;
    }
    if (loading) return;
    if (!engine) {
      loading = true;
      try {
        const { montar } = await import('./escenario');
        if (!enabled()) return;
        engine = montar(canvas,model);
      } catch (error) {
        fallback(error);
        return;
      } finally { loading = false; }
    }
    root.classList.add('inmersivo');
    pause.hidden = false;
    measure();
  }
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.dataset.detener = String(!paused);
    pause.querySelector('span')!.textContent = paused ? 'Reanudar' : 'Pausar';
    root.classList.toggle('pausa',paused);
    last = 0;
    schedule();
  });
  function point(event: PointerEvent) {
    if (paused || !event.isPrimary) return;
    px = event.clientX;
    py = event.clientY;
    radius = Math.min(106, width * .145);
  }
  window.addEventListener('pointermove', point, {passive:true});
  window.addEventListener('pointerdown', point, {passive:true});
  window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') radius = 0; });
  window.addEventListener('pointercancel', () => radius = 0);
  document.addEventListener('pointerleave', () => radius = 0);
  window.addEventListener('scroll', invalidate, { passive: true });
  window.addEventListener('resize', () => { if (engine && enabled()) measure(); });
  document.fonts.ready.then(invalidate);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : invalidate());
  window.addEventListener('pageshow', invalidate);
  reduced.addEventListener('change', sync);
  compact.addEventListener('change', sync);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback('Contexto suspendido'); });
  canvas.addEventListener('webglcontextrestored', () => {
    engine?.dispose();
    engine = undefined;
    failed = false;
    sync();
  });
  sync();
}
