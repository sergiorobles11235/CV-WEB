import { limitar, tramo } from './recorrido';

type Chapter = {
  id: string;
  amplitude: number;
  frequency: number;
  focus: number;
  grid: number;
  particles: number;
};

const timeline: Chapter[] = [
  { id: 'inicio', amplitude: 0.36, frequency: 0.9, focus: 0.72, grid: 0, particles: 1 },
  { id: 'perfil', amplitude: 0.23, frequency: 1.1, focus: 0.23, grid: 0.1, particles: 0.48 },
  { id: 'laboratorio', amplitude: 0.7, frequency: 1.8, focus: 0.71, grid: 0, particles: 0.73 },
  { id: 'red', amplitude: 0.25, frequency: 1.35, focus: 0.28, grid: 0.42, particles: 0.9 },
  { id: 'percepcion', amplitude: 0.07, frequency: 1.1, focus: 0.78, grid: 1, particles: 0.28 },
  { id: 'proyectos', amplitude: 0.37, frequency: 0.74, focus: 0.2, grid: 0.1, particles: 0.65 },
  { id: 'cv', amplitude: 0.13, frequency: 0.95, focus: 0.9, grid: 0.19, particles: 0.32 },
  { id: 'maestria', amplitude: 0.22, frequency: 1.2, focus: 0.28, grid: 0.04, particles: 0.69 },
  { id: 'contacto', amplitude: 0.46, frequency: 0.83, focus: 0.51, grid: 0.06, particles: 1 },
];
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const fraction = (n: number) => n - Math.floor(n);

export function initFondo() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-fondo]');
  const button = document.querySelector<HTMLButtonElement>('[data-fondo-toggle]');
  if (!canvas || !button) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const layer = { canvas, button, ctx };
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  const chapters = timeline.flatMap((chapter) => {
    const element = document.getElementById(chapter.id);
    return element ? [{ chapter, element }] : [];
  });

  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  let time = 0;
  let bounds: { y: number; chapter: Chapter }[] = [];
  let stopped = false;
  try { stopped = localStorage.getItem('cv-fondo') === 'paused'; } catch {}
  let pointer = 0;
  let cursor = 0;
  let pausedAt = scrollY;

  const flowing = () => !stopped && !reduced.matches;
  function syncControl() {
    const name = stopped ? 'Reanudar animación de fondo' : 'Pausar animación de fondo';
    layer.button.dataset.paused = String(stopped);
    layer.button.setAttribute('aria-label', name);
    layer.button.title = name;
    layer.button.hidden = reduced.matches;
  }

  function measure() {
    const rect = layer.canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    const ratio = Math.min(devicePixelRatio || 1, width < 720 ? 1 : 1.35);
    const pixelWidth = Math.max(1, Math.round(width * ratio));
    const pixelHeight = Math.max(1, Math.round(height * ratio));
    if (layer.canvas.width !== pixelWidth || layer.canvas.height !== pixelHeight) {
      layer.canvas.width = pixelWidth;
      layer.canvas.height = pixelHeight;
    }
    layer.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    bounds = chapters.map(({ chapter, element }) => ({
      chapter,
      y: element.getBoundingClientRect().top + window.scrollY,
    }));
  }

  function render(now: number) {
    frame = 0;
    if (document.hidden || !width || !height) return;
    if (flowing() && last && now - last < (width < 720 ? 40 : 29)) {
      queue();
      return;
    }
    if (flowing()) time += Math.min(80, last ? now - last : 0) / 1000;
    last = now;
    cursor = flowing() ? mix(cursor, pointer, 0.1) : 0;
    const g = layer.ctx;
    g.clearRect(0, 0, width, height);
    const scrollPosition = reduced.matches ? 0 : stopped ? pausedAt : scrollY;
    const at = scrollPosition + height * 0.58;
    const next = bounds.findIndex((mark) => mark.y > at);
    const after = next === -1 ? bounds.at(-1) : bounds[next];
    const before = next <= 0 ? after : bounds[next - 1];
    const from = before?.chapter ?? timeline[0];
    const to = after?.chapter ?? from;
    const progress = before && after && before !== after
      ? tramo(Math.max(before.y, after.y - height * 1.1), after.y, at)
      : 0;

    const amplitude = mix(from.amplitude, to.amplitude, progress);
    const frequency = mix(from.frequency, to.frequency, progress);
    const grid = mix(from.grid, to.grid, progress);
    const density = mix(from.particles, to.particles, progress);
    const dx = width * (mix(from.focus, to.focus, progress) + cursor * 0.15);
    const ambient = time + scrollPosition * 0.0017;
    const centerY = height * (0.55 + Math.sin(ambient * 0.27) * 0.13);
    const day = root.dataset.atmosfera === 'day';
    const mobile = width < 720;
    const glow = g.createRadialGradient(dx, centerY, 0, dx, centerY, Math.max(width, height) * 0.67);
    glow.addColorStop(0, day ? '#7bb6dc54' : '#2566dc4f');
    glow.addColorStop(0.46, day ? '#adbcf92b' : '#6045ea29');
    glow.addColorStop(1, day ? '#a4bbdb00' : '#6142e400');
    g.fillStyle = glow;
    g.fillRect(0, 0, width, height);

    const gradient = g.createLinearGradient(0, 0, width, height * 0.9);
    gradient.addColorStop(0, day ? '#136b9b1f' : '#56e2fb28');
    gradient.addColorStop(0.54, day ? '#35548d53' : '#5fcaf187');
    gradient.addColorStop(1, day ? '#85559f32' : '#b580fa69');
    g.strokeStyle = gradient;
    g.lineWidth = mobile ? 0.85 : 1.1;
    const count = mobile ? 16 : 28;
    const samples = mobile ? 25 : 43;
    for (let row = 0; row < count; row++) {
      const band = row / (count - 1);
      g.globalAlpha = Math.sin(Math.PI * band) * (row % 5 === 0 ? 0.8 : 0.42);
      g.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = u * width;
        const ripple = Math.sin(u * 7 * frequency + band * 4 - ambient * 1.02)
          + 0.37 * Math.cos(u * 12 + band * 8 + ambient * 0.49);
        const spread = 0.24 + 0.66 * Math.sin(u * Math.PI);
        const y = centerY + (band - 0.5) * height * (0.29 + grid * 0.34)
          + ripple * amplitude * spread * height * 0.32
          + (u - 0.5) * height * (0.18 - 0.29 * grid);
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }

    if (grid > 0.06) {
      const y = height * (0.25 + 0.55 * fraction(ambient * 0.11));
      g.globalAlpha = grid * 0.43;
      g.beginPath();
      const columns = mobile ? 8 : 14;
      for (let i = 0; i <= columns; i++) {
        const x = width * i / columns;
        g.moveTo(mix(dx, x, 0.64), height * 0.16);
        g.lineTo(x, height);
      }
      g.stroke();
      g.globalAlpha = grid * 0.72;
      g.fillStyle = gradient;
      g.fillRect(0, y, width, 1.5);
    }

    g.fillStyle = day ? '#286898' : '#9ceafc';
    const drift = ambient * 0.014;
    for (let i = 1; i <= (mobile ? 37 : 86); i++) {
      const x = fraction(i * 0.618033 + drift * (1 + i % 4)) * width;
      const y = fraction(i * 0.414214 - drift * 0.71) * height;
      const near = 1 - limitar(Math.abs(x - dx) / width);
      g.globalAlpha = density * near * (0.28 + 0.24 * Math.sin(ambient * 1.6 + i));
      g.fillRect(x, y, i % 7 === 0 ? 2.6 : 1.35, i % 7 === 0 ? 2.6 : 1.35);
    }
    g.globalAlpha = 1;
    if (flowing()) queue();
  }

  function queue() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }

  function onPreference() {
    last = 0;
    syncControl();
    queue();
  }

  layer.button.addEventListener('click', () => {
    pausedAt = scrollY;
    stopped = !stopped;
    try { localStorage.setItem('cv-fondo', stopped ? 'paused' : 'playing'); } catch {}
    onPreference();
  });
  reduced.addEventListener('change', onPreference);
  window.addEventListener('pointermove', (event) => {
    if (width && fine.matches && flowing()) pointer = event.clientX / width - 0.5;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer = 0; });
  window.addEventListener('scroll', () => {
    if (flowing()) queue();
  }, { passive: true });
  window.addEventListener('cv:atmosfera-change', queue);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else queue();
  });
  function resize() {
    measure();
    queue();
  }
  window.addEventListener('resize', resize);
  const observer = new ResizeObserver(resize);
  observer.observe(document.body);
  for (const { element } of chapters) observer.observe(element);
  root.classList.add('has-fondo');
  syncControl();
  resize();
}
