import Lenis from 'lenis';
import { recorrido } from './recorrido';

export function initChoreography() {
  const header = document.querySelector<HTMLElement>('.top')!;
  const toggle = header.querySelector<HTMLButtonElement>('[data-menu]')!;
  const menu = header.querySelector('nav')!;
  const anchors = [...menu.querySelectorAll<HTMLAnchorElement>('[data-nav]')];
  const sections = anchors.map((a) => document.getElementById(a.dataset.nav!));
  const contact = document.getElementById('contacto');
  const meter = header.querySelector<HTMLElement>('[data-scroll-meter]');

  function setOpen(open: boolean) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  toggle.hidden = false;
  setOpen(false);
  toggle.onclick = () => setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', (e) => {
    if (!toggle.contains(e.target as Node)) setOpen(false);
  });
  document.addEventListener('focusin', (e) => {
    if (!header.contains(e.target as Node)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  matchMedia('(max-width:960px)').addEventListener('change', () => setOpen(false));

  function track() {
    header.classList.toggle('solid', scrollY > 12);
    if (meter) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      meter.style.transform = `scaleX(${progress})`;
    }
    let index = -1;
    sections.forEach((s, i) => {
      if (s && s.getBoundingClientRect().top < innerHeight * 0.35) index = i;
    });
    if (contact && contact.getBoundingClientRect().top < innerHeight * 0.45) index = -1;
    anchors.forEach((a, i) => {
      if (i === index && !a.hasAttribute('aria-current'))
        a.setAttribute('aria-current', 'location');
      if (i !== index) a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', track, { passive: true });
  window.addEventListener('resize', track);
  track();

  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  // Lenis scroll inercial cuando el usuario no ha pedido movimiento reducido
  let lenis: Lenis | null = null;
  let lenisRaf = 0;

  function stopLenis() {
    if (lenisRaf) {
      cancelAnimationFrame(lenisRaf);
      lenisRaf = 0;
    }
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }
    document.documentElement.classList.remove('lenis');
  }

  function startLenis() {
    if (reduced.matches || lenis) return;
    lenis = new Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    document.documentElement.classList.add('lenis');
    const raf = (time: number) => {
      if (!lenis) return;
      lenis.raf(time);
      lenisRaf = requestAnimationFrame(raf);
    };
    lenisRaf = requestAnimationFrame(raf);
  }

  startLenis();
  reduced.addEventListener('change', () => {
    if (reduced.matches) stopLenis();
    else startLenis();
  });

  // Navegación suave con Lenis en enlaces internos de la misma página
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')) {
    link.addEventListener('click', (e) => {
      if (!lenis) return;
      const href = link.getAttribute('href');
      if (!href) return;
      const targetUrl = new URL(href, window.location.href);
      if (targetUrl.pathname !== window.location.pathname || !targetUrl.hash) return;
      const targetEl = document.getElementById(decodeURIComponent(targetUrl.hash.slice(1)));
      if (!targetEl) return;
      e.preventDefault();
      setOpen(false);
      lenis.scrollTo(targetEl, { offset: 0 });
    });
  }

  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      if (!reduced.matches)
        target.animate(
          [
            { opacity: 0.15, transform: 'translateY(42px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 930, easing: 'cubic-bezier(.19,1,.22,1)' },
        );
      observer.unobserve(target);
    }
  });
  if (!CSS.supports('animation-timeline: view()')) {
    document.querySelectorAll('[data-enter]').forEach((el) => observer.observe(el));
  }

  // Inclinación 3D sutil y brillo especular en filas de proyectos
  if (finePointer.matches && !reduced.matches) {
    for (const card of document.querySelectorAll<HTMLElement>('.project')) {
      card.addEventListener('pointermove', (e) => {
        if (reduced.matches) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - ny) * 3.6;
        const ry = (nx - 0.5) * 3.6;
        card.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
        card.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    }
  }

  // Parallax diferencial suave en la segunda fotografía de robótica
  const photosWrap = document.querySelector<HTMLElement>('#maestria .photos');
  const secondPhoto = photosWrap?.querySelector<HTMLElement>('figure:nth-child(2)');
  if (photosWrap && secondPhoto) {
    recorrido(
      photosWrap,
      (p, isReduced) => {
        if (isReduced || matchMedia('(max-width: 760px)').matches) {
          secondPhoto.style.transform = '';
          return;
        }
        const offset = (p - 0.5) * -42;
        secondPhoto.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      },
      false,
    );
  }

  const print = document.querySelector<HTMLButtonElement>('[data-print]');
  if (print) {
    print.hidden = false;
    print.onclick = () => window.print();
    let closed: HTMLDetailsElement[] = [];
    window.addEventListener('beforeprint', () => {
      closed = [...document.querySelectorAll<HTMLDetailsElement>('#cv details:not([open])')];
      closed.forEach((d) => (d.open = true));
    });
    window.addEventListener('afterprint', () => closed.forEach((d) => (d.open = false)));
  }
}
