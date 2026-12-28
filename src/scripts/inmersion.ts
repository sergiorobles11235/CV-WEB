import { limitar, tramo } from './recorrido';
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
    ribbonsWrap: section.querySelector<HTMLElement>('.cintas')!,
    ribbons: [...section.querySelectorAll<HTMLElement>('.cinta')],
    heading: section.querySelector<HTMLElement>('.encabezado')!,
    notes: [...section.querySelectorAll<HTMLElement>('.nota')],
    link: document.querySelector<HTMLAnchorElement>(`nav a[href="#${section.id}"]`)!,
  }));
  const nav = document.querySelector('nav')!;
  const lines = [...document.querySelectorAll<SVGGElement>('#enlaces g')].map(group => ({
    group,
    path: group.querySelector('path')!,
    dots: group.querySelectorAll('circle'),
  }));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 960px), (max-aspect-ratio: 1/1)');
  const compact = matchMedia('(max-height: 570px), (max-width: 680px) and (max-height: 610px)');
  let engine: ReturnType<typeof montar> | undefined;
  let loading = false, failed = false, paused = false;
  let raf = 0, time = 0, last = 0, dirty = true;
  let active = -1, tilt = 0, journey = 0, converge = 0;
  let milestone = 0, phase = 0, impulse = 0;
  // Desfase inicial de cada fila en fracciones de un bloque.
  const ribbonStarts = [-0.025, 0, 0.27, 0.41, 0.55, 0.69, 0.82, -0.25];
  let lastScroll = scrollY;
  let width = 0, height = 0, span = 0, center = 0;
  let px = 0, py = 0, radius = 0;
  let links: ({ note: HTMLElement; right: boolean; featured: boolean } | null)[] = [];
  let hoveredNote: HTMLElement | null = null;
  let pinnedNote: HTMLElement | null = null;
  let mediaBounds: DOMRect | undefined;
  let starts: number[] = [];

  for (const s of stops) {
    for (const note of s.notes) {
      const btn = note.querySelector<HTMLButtonElement>('.nota-cabeza');
      note.addEventListener('pointerenter', () => {
        if (!narrow.matches) {
          hoveredNote = note;
          invalidate();
        }
      });
      note.addEventListener('pointerleave', () => {
        if (hoveredNote === note) {
          hoveredNote = null;
          invalidate();
        }
      });
      note.addEventListener('focusin', () => {
        hoveredNote = note;
        invalidate();
      });
      note.addEventListener('focusout', () => {
        if (hoveredNote === note) {
          hoveredNote = null;
          invalidate();
        }
      });
      btn?.addEventListener('click', () => {
        if (narrow.matches || s.section.id === 'convergencia') return;
        pinnedNote = pinnedNote === note ? null : note;
        invalidate();
      });
    }
  }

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
    const index = Math.max(0, stops.findLastIndex((_, i) => starts[i] <= y + 0.5));
    const local = limitar((y - starts[index]) / (starts[index + 1] - starts[index]));
    const final = index === stops.length - 1;
    const mix = final ? 0 : tramo(0.68, 1, local);
    journey = index + mix;
    const current = mix > 0.5 ? index + 1 : index;
    if (current !== active) {
      pinnedNote = null;
      hoveredNote = null;
      stops.forEach((s, i) => {
        s.section.classList.toggle('activa', current === i);
        if (current === i) s.link.setAttribute('aria-current', 'location');
        else s.link.removeAttribute('aria-current');
      });
      active = current;
    }
    bar.style.transform = 'scaleX(' + limitar(y / starts.at(-1)!) + ')';
    const stop = stops[active];
    const progress = final ? local : Math.min(local / 0.68, 1);
    tilt = (progress - 0.45) * (1 - mix) - 0.45 * mix;
    const mobile = narrow.matches;
    const connected = mix < 0.08 || mix > 0.92;
    phase = mix > 0.5 ? 0 : progress;
    const fade = 1 - Math.sin(mix * Math.PI);
    const drift = mix > 0.5 ? (mix - 1) * 0.35 : local;

    stop.word.style.setProperty('--viaje', (tilt * -0.17 * width) + 'px');
    stop.word.style.opacity = String(0.085 * fade);
    const top = stop.heading.offsetTop + stop.heading.offsetHeight + (mobile ? 10 : 15);
    const count = stop.notes.length;
    const isConvergence = stop.section.id === 'convergencia';
    const single = isConvergence || mobile;
    const position = phase * count;
    milestone = Math.min(Math.max(0, count - 1), Math.floor(position));
    if (isConvergence) {
      converge = tramo(0.02, 0.94, phase);
    } else {
      converge = active > 5 ? 1 : 0;
    }

    // Visibilidad progresiva + cápsula activa expandida (por scroll, hover o clic)
    // Aplicar clases y paralaje antes de medir bottom y dimensionar .medio.
    const parallaxScales = [-52, -60, -46];
    const parallaxFactor = Math.min(1, Math.max(0.45, (height - 560) / 340));
    const visibleFlags = stop.notes.map((_, k) => (single ? k === milestone : true));
    const hoveredIdx = hoveredNote ? stop.notes.indexOf(hoveredNote) : -1;
    const pinnedIdx = pinnedNote ? stop.notes.indexOf(pinnedNote) : -1;
    let featuredIdx = -1;
    if (single) {
      featuredIdx = milestone;
    } else if (hoveredIdx >= 0 && visibleFlags[hoveredIdx]) {
      featuredIdx = hoveredIdx;
    } else if (pinnedIdx >= 0 && visibleFlags[pinnedIdx]) {
      featuredIdx = pinnedIdx;
    } else {
      const scrollSlot = Math.min(Math.max(0, count - 1), Math.floor(phase * count));
      if (visibleFlags[scrollSlot]) featuredIdx = scrollSlot;
      else {
        for (let k = visibleFlags.length - 1; k >= 0; k--) {
          if (visibleFlags[k]) { featuredIdx = k; break; }
        }
      }
    }

    stop.notes.forEach((note, k) => {
      const show = visibleFlags[k];
      const featured = show && k === featuredIdx;
      const expanded = show && (single || featured);
      note.classList.toggle('visible', show);
      note.classList.toggle('destacada', featured);
      note.classList.toggle('expandida', expanded);
      note.classList.toggle('secundaria', show && !single && !featured);
      const btn = note.querySelector('.nota-cabeza');
      if (btn instanceof HTMLButtonElement) {
        btn.setAttribute('aria-expanded', String(mobile ? true : expanded));
      }
      const offset = mobile ? 0 : (drift - 0.42) * (isConvergence ? -30 : (parallaxScales[k] ?? -52)) * parallaxFactor;
      note.style.setProperty('--paralaje', offset.toFixed(1) + 'px');
    });

    const footer = (stop.actions ?? nav).getBoundingClientRect().top;
    const activeMobileNote = mobile && count ? stop.notes[milestone] : undefined;
    const bottom = (activeMobileNote ? activeMobileNote.getBoundingClientRect().top : footer) - 12;
    const room = mobile || !count ? width * 0.9 : width - 2 * stop.notes[0].offsetWidth - 2 * stop.notes[0].offsetLeft;
    const space = Math.max(1, bottom - top);
    stop.ribbonsWrap.style.top = top + 'px';
    stop.ribbonsWrap.style.height = space + 'px';
    stop.ribbonsWrap.style.opacity = String(fade);
    span = isConvergence
      ? Math.min(width * 0.96, space * 1.38)
      : Math.min(room * (mobile ? 1 : 1.08), space * 1.24);
    canvas.style.maskImage = `linear-gradient(transparent ${top - 44}px, #000 ${top + 18}px, #000 ${bottom - 4}px, transparent ${bottom + 48}px)`;
    center = (top + bottom) / 2;

    mediaBounds = undefined;
    if (stop.media) {
      const media = stop.media;
      const available = Math.max(1, (space - 12) * 1.44);
      media.style.width = Math.max(1, Math.min(room * 0.9, available)) + 'px';
      media.style.top = center + 'px';
      mediaBounds = media.getBoundingClientRect();
    }

    links = lines.map((line, k) => {
      const noteIdx = isConvergence ? milestone : k;
      const note = stop.notes[noteIdx];
      const show = connected && (!isConvergence || k === 0) && Boolean(note && visibleFlags[noteIdx]);
      const featured = show && noteIdx === featuredIdx;
      line.group.setAttribute('visibility', show ? 'visible' : 'hidden');
      line.group.classList.toggle('destacado', featured);
      if (!show || !note) return null;
      return { note, right: !isConvergence && k === 1, featured };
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
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!paused) {
      time += dt;
      // Solo el impulso se amortigua. El encaje responde directamente al scroll.
      const delta = (scrollY - lastScroll) / Math.max(1, height);
      impulse = Math.max(-1, Math.min(1, impulse * Math.exp(-dt * 7) + delta * 2.8));
      const r = engine.cursor.z;
      if (r < 1) engine.wake.set(px, height - py);
      engine.cursor.set(px, height - py, r + (radius - r) * (1 - Math.exp(-dt * 14)));
      engine.wake.x += (px - engine.wake.x) * (1 - Math.exp(-dt * 6));
      engine.wake.y += (height - py - engine.wake.y) * (1 - Math.exp(-dt * 6));
    }
    lastScroll = scrollY;

    // Dos bloques idénticos por fila. Al recorrer la mitad, el segundo ocupa el lugar del primero.
    const ribbons = stops[active].ribbons;
    const travel = time / 105 + phase * 0.28 + active * 0.11;
    ribbons.forEach((ribbon, k) => {
      const direction = k % 2 ? -1 : 1;
      const speed = 0.8 + (k % 3) * 0.22;
      const start = narrow.matches && k === ribbons.length - 1 ? 0 : ribbonStarts[k] ?? 0;
      const offset = start + direction * speed * travel;
      ribbon.style.transform = 'translate3d(' + (-50 * (offset - Math.floor(offset))) + '%,0,0)';
    });
    try {
      engine.paint(time, journey, tilt, Math.max(span, 1), center, converge, phase, impulse);
      const isConvergence = stops[active].section.id === 'convergencia';
      links.forEach((link, k) => {
        if (!link) return;
        const rect = link.note.getBoundingClientRect();
        const mobile = narrow.matches;
        const ax = mobile ? rect.left + rect.width / 2 : (link.right ? rect.left : rect.right);
        const ay = mobile ? rect.top : rect.top + rect.height / 2;
        let [x, y] = engine!.project(active, isConvergence ? milestone : k);
        if (mediaBounds) {
          if (mobile) {
            x = width / 2 + Math.max(-width * 0.2, Math.min(width * 0.2, (x - width / 2) * 0.24));
            y = mediaBounds.bottom + 5;
          } else {
            const edge = link.right ? mediaBounds.right : mediaBounds.left;
            x = edge + (ax - edge) * 0.27;
            y = Math.min(mediaBounds.bottom - 16, Math.max(mediaBounds.top + 16, y));
          }
        }
        const line = lines[k];
        if (mobile) {
          const lead = Math.min(26, Math.max(12, Math.abs(ay - y) * 0.22));
          line.path.setAttribute(
            'd',
            `M${ax.toFixed(1)} ${ay.toFixed(1)}L${ax.toFixed(1)} ${(ay - lead).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`,
          );
        } else {
          const lead = Math.min(34, Math.max(14, Math.abs(x - ax) * 0.24));
          const dir = x >= ax ? 1 : -1;
          line.path.setAttribute(
            'd',
            `M${ax.toFixed(1)} ${ay.toFixed(1)}L${(ax + dir * lead).toFixed(1)} ${ay.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`,
          );
        }
        for (const circle of line.dots) {
          circle.setAttribute('cx', String(x));
          circle.setAttribute('cy', String(y));
        }
        const baseR = link.featured ? 11.2 : 8.6;
        const amp = link.featured ? 2.2 : 1.4;
        line.dots[0].setAttribute('r', String(baseR + amp * Math.sin(time * 4 + k)));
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
      root.classList.remove('inmersivo', 'lista');
      pause.hidden = true;
      stops.forEach(({ media, notes }) => {
        media?.style.removeProperty('width');
        notes.forEach(n => {
          n.classList.remove('visible', 'destacada', 'expandida', 'secundaria');
          const btn = n.querySelector('.nota-cabeza');
          if (btn instanceof HTMLButtonElement) btn.setAttribute('aria-expanded', 'true');
        });
      });
      stops.forEach(s => s.link.removeAttribute('aria-current'));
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
        engine = montar(canvas, model);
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
    impulse = 0;
    radius = 0;
    engine?.cursor.set(0, 0, 0);
    pause.setAttribute('aria-pressed', String(paused));
    pause.dataset.detener = String(!paused);
    pause.querySelector('span')!.textContent = paused ? 'Reanudar' : 'Pausar';
    root.classList.toggle('pausa', paused);
    last = 0;
    schedule();
  });
  function point(event: PointerEvent) {
    if (paused || !event.isPrimary) return;
    if (event.target instanceof Element && event.target.closest('button, a, summary, .nota')) {
      radius = 0;
      return;
    }
    px = event.clientX;
    py = event.clientY;
    radius = Math.min(130, width * .21, height * .21);
  }
  window.addEventListener('pointermove', point, { passive: true });
  window.addEventListener('pointerdown', point, { passive: true });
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
