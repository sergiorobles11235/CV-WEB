import { limitar, tramo } from './recorrido';
import type { createFondo3D, FondoFrame } from './fondo3d';

const sceneNames = ['Red neuronal', 'Atractor de Lorenz', 'Capas de visión'];
const nativeControl = 'a, button, input, select, textarea, label, summary, video, [contenteditable]';

export function dragAxis(dx: number, dy: number): 'orbit' | 'scroll' | undefined {
  const horizontal = Math.abs(dx);
  const vertical = Math.abs(dy);
  if (horizontal > 9 && horizontal > vertical * 1.35) return 'orbit';
  if (vertical > 9 && vertical >= horizontal * .74) return 'scroll';
}

function preserveInitialAnchor(main: HTMLElement) {
  const target = document.getElementById(location.hash.slice(1));
  if (!target || !main.contains(target) || target.id === 'inicio') return;

  const controller = new AbortController();
  let frame = 0;
  const align = () => {
    if (controller.signal.aborted || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const top = target.getBoundingClientRect().top + window.scrollY - margin;
      window.scrollTo({ top, behavior: 'instant' });
    });
  };
  const observer = new ResizeObserver(align);
  const stop = () => controller.abort();
  const timeout = window.setTimeout(stop, 4200);
  controller.signal.addEventListener('abort', () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.clearTimeout(timeout);
  }, { once: true });
  for (const name of ['wheel', 'pointerdown', 'keydown', 'touchstart', 'hashchange'] as const)
    window.addEventListener(name, stop, { once: true, passive: true, signal: controller.signal });
  for (const name of ['load', 'resize'] as const)
    window.addEventListener(name, align, { signal: controller.signal });
  document.fonts.ready.then(align);
  observer.observe(main);
}

export function initFondo() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-fondo]');
  const track = document.querySelector<HTMLElement>('#inicio.opening-track');
  const opening = track?.querySelector<HTMLElement>('.hero');
  const model = opening?.querySelector<SVGElement>('svg.model');
  const sculpture = model?.parentElement;
  const main = track?.closest('main');
  const pause = document.querySelector<HTMLButtonElement>('[data-fondo-toggle]');
  const scenes = track?.querySelector<HTMLElement>('[data-scenes]');
  const profile = document.querySelector<HTMLElement>('#perfil');
  const vision = document.querySelector<HTMLElement>('#red');
  const thesis = document.querySelector<HTMLElement>('#percepcion');
  const projects = document.querySelector<HTMLElement>('#proyectos');
  const cv = document.querySelector<HTMLElement>('#cv');
  if (!canvas || !track || !opening || !model || !sculpture || !main || !pause || !scenes ||
      !profile || !vision || !thesis || !projects || !cv) return;
  preserveInitialAnchor(main);

  const root = document.documentElement;
  const passages = [...track.querySelectorAll<HTMLElement>('.passage')];
  const sceneTitle = scenes.querySelector<HTMLElement>('[data-scene-name]')!;
  const sceneNumber = scenes.querySelector<HTMLElement>('.num')!;
  const progressBar = scenes.querySelector<HTMLElement>('.rule')!;
  const orbits = sculpture.querySelector<SVGElement>('.orbits')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');
  const coarse = matchMedia('(pointer: coarse)');

  let engine: ReturnType<typeof createFondo3D> | undefined;
  let scene: FondoFrame | undefined;
  let failed = false;
  let loading = false;
  let dirty = true;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let mode = -1;
  let orbit = 0;
  let yaw = 0;
  let pointerYaw = 0;
  let pitch = 0;
  let pointerPitch = 0;
  let paused = false;
  try {
    paused = localStorage.getItem('cv-fondo') === 'paused';
  } catch {}

  function updateLayout(active: boolean) {
    if (track!.classList.contains('running') !== active) {
      const nearScroll = scrollY;
      const fragment = document.getElementById(location.hash.slice(1));
      const anchored = fragment && Math.abs(fragment.getBoundingClientRect().top) < innerHeight * .35;
      track!.classList.toggle('running', active);
      if (anchored && fragment !== track && nearScroll > 0) fragment.scrollIntoView({ behavior: 'instant' });
    }
    scenes!.hidden = !active;
    if (!active) {
      for (const [i, passage] of passages.entries()) passage.setAttribute('aria-hidden', String(i !== 0));
      mode = -1;
    }
  }

  function updatePause() {
    const label = paused ? 'Reanudar animación de fondo' : 'Pausar animación de fondo';
    pause!.hidden = !engine || reduced.matches || failed;
    pause!.setAttribute('aria-label', label);
    pause!.title = label;
    pause!.dataset.paused = String(paused);
  }

  function updateComposition() {
    if (!engine || !scene) return;
    const h = Math.max(1, window.innerHeight);
    const w = Math.max(1, root.clientWidth);
    const intro = track!.getBoundingClientRect();
    const heroBox = opening!.getBoundingClientRect();
    const art = sculpture!.getBoundingClientRect();
    const heroProgress = limitar(-intro.top / Math.max(1, intro.height - heroBox.height));
    const departure = 1 - tramo(0.08, .98, intro.bottom / h);
    const formation = tramo(.015, .48, heroProgress);
    const faculty = tramo(.52, .91, heroProgress);
    const profileBottom = profile!.getBoundingClientRect().bottom / h;
    const visionTop = vision!.getBoundingClientRect().top / h;
    const thesisTop = thesis!.getBoundingClientRect().top / h;
    const projectTop = projects!.getBoundingClientRect().top / h;
    const cvTop = cv!.getBoundingClientRect().top / h;
    const visionEntry = Math.max(1 - tramo(.1, .86, profileBottom), 1 - tramo(-.3, .64, visionTop));
    const thesisEntry = 1 - tramo(-.6, .66, thesisTop);
    const projectsEntry = 1 - tramo(-.8, .82, projectTop);
    const cvEntry = 1 - tramo(-.35, .75, cvTop);

    const network = Math.max(faculty * .69, visionEntry) * (1 - cvEntry);
    const terrain = thesisEntry * (1 - cvEntry);
    scene.blend.set(.23 + .77 * Math.max(formation, departure), network, terrain);
    const mobile = portrait.matches;
    const artX = (art.left + art.width / 2) / w;
    const artY = (art.top - heroBox.top + art.height / 2) / h;
    const ambientX = mobile ? .64 - projectsEntry * .33 + cvEntry * .23 : .78 - projectsEntry * .46 + cvEntry * .37;
    const ambientY = mobile ? .55 + projectsEntry * .11 - cvEntry * .1 : .52 + projectsEntry * .11 - cvEntry * .13;
    const ambientSpan = mobile ? Math.min(w * .97, h * .79) : Math.min(w * .64, h * .99);
    scene.x = artX * (1 - departure) + ambientX * departure;
    scene.y = artY * (1 - departure) + ambientY * departure;
    scene.span = Math.max(150, art.width * .82 * (1 - departure) + ambientSpan * departure);
    scene.opacity = 1 - departure * (mobile ? .47 : .34);
    scene.day = root.dataset.atmosfera === 'day';

    const nextMode = faculty > .45 ? 2 : formation > .40 ? 1 : 0;
    if (nextMode !== mode) {
      mode = nextMode;
      sceneTitle.textContent = sceneNames[mode];
      sceneNumber.textContent = '0' + (mode + 1);
      passages.forEach((passage, i) => passage.setAttribute('aria-hidden', String(i !== mode)));
    }
    progressBar.style.setProperty('--progress', String(heroProgress));
    orbits.style.opacity = String(.65 * (1 - formation * .76));
    orbits.style.rotate = heroProgress * 47 + 'deg';
  }

  function draw(now: number) {
    frame = 0;
    if (!engine || !scene || failed || reduced.matches || document.hidden) return;
    const interval = coarse.matches || portrait.matches ? 29 : 21;
    if (!paused && last && now - last < interval - 1) {
      queue();
      return;
    }
    const dt = last ? Math.min((now - last) / 1000, .06) : 0;
    last = now;
    if (dirty) {
      updateComposition();
      dirty = false;
    }
    if (!paused) elapsed += dt;
    const ease = paused ? 1 : 1 - Math.exp(-Math.max(dt, .018) * 11);
    yaw += (orbit + pointerYaw - yaw) * ease;
    pitch += (pointerPitch - pitch) * ease;
    scene.time = elapsed;
    scene.yaw = yaw;
    scene.pitch = pitch;
    try {
      engine.draw(scene);
      root.classList.add('fondo-listo');
    } catch (error) {
      fallback(error);
      return;
    }
    if (!paused) queue();
  }

  function queue() {
    if (!frame && engine && !failed && !reduced.matches && !document.hidden)
      frame = requestAnimationFrame(draw);
  }

  function invalidate() {
    dirty = true;
    queue();
  }

  function resize() {
    const size = canvas!.getBoundingClientRect();
    engine?.resize(size.width, size.height);
    invalidate();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }

  function fallback(error: unknown) {
    failed = true;
    stop();
    root.classList.remove('fondo-listo');
    updateLayout(false);
    updatePause();
    console.warn('Vista estática del portafolio activa', error);
  }

  function syncPreference() {
    const active = Boolean(engine && !failed && !reduced.matches);
    stop();
    updateLayout(active);
    if (active) invalidate();
    else root.classList.remove('fondo-listo');
    updatePause();
  }

  function ensureRenderer() {
    if (loading || engine || failed || reduced.matches) return;
    loading = true;
    import('./fondo3d').then(({ createFondo3D }) => {
      engine = createFondo3D(canvas!, model!);
      scene = { blend: engine.blend, time: 0, yaw: 0, pitch: 0, x: .5, y: .5, span: 400, opacity: 1, day: false };
      syncPreference();
      resize();
    }).catch(fallback);
  }

  pause.addEventListener('click', () => {
    paused = !paused;
    try {
      localStorage.setItem('cv-fondo', paused ? 'paused' : 'playing');
    } catch {}
    updatePause();
    last = 0;
    queue();
  });

  track.querySelector('[data-fondo-turn]')?.addEventListener('click', () => {
    orbit += .54;
    queue();
  });

  let drag: { id: number; x: number; y: number; orbit: number; active: boolean } | undefined;

  main.addEventListener('pointerdown', (event) => {
    if (!root.classList.contains('fondo-listo') || !(event.target instanceof Element)) return;
    if (!event.isPrimary) {
      drag = undefined;
      return;
    }
    if (event.button !== 0 || event.target.closest(nativeControl)) return;
    if (event.pointerType === 'mouse' && !sculpture.contains(event.target)) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, orbit, active: false };
  }, { passive: true });

  main.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.active) {
        const axis = dragAxis(dx, dy);
        if (!axis) return;
        if (axis === 'scroll') {
          drag = undefined;
          return;
        }
        drag.active = true;
        main.setPointerCapture(event.pointerId);
      }
      pointerYaw = 0;
      orbit = drag.orbit + dx * .011;
      queue();
    } else if (event.pointerType === 'mouse' && !paused) {
      pointerYaw = (event.clientX / innerWidth - .5) * .16;
      pointerPitch = (event.clientY / innerHeight - .5) * .15;
    }
  }, { passive: true });

  for (const name of ['pointerup', 'pointercancel'] as const) {
    window.addEventListener(name, (event) => {
      if (event.pointerId === drag?.id) drag = undefined;
    }, { passive: true });
  }
  main.addEventListener('lostpointercapture', (event) => {
    if (event.target === main && event.pointerId === drag?.id) drag = undefined;
  });
  main.addEventListener('pointerleave', () => {
    pointerYaw = pointerPitch = 0;
  });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    fallback('El navegador suspendió WebGL');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    engine?.dispose();
    engine = undefined;
    scene = undefined;
    loading = failed = false;
    ensureRenderer();
  });
  window.addEventListener('scroll', invalidate, { passive: true });
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', invalidate);
  window.addEventListener('cv:atmosfera-change', invalidate);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else invalidate();
  });
  reduced.addEventListener('change', () => {
    syncPreference();
    ensureRenderer();
  });
  if ('ResizeObserver' in window) new ResizeObserver(invalidate).observe(document.body);
  ensureRenderer();
}
