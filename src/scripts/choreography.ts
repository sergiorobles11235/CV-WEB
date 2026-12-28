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
  let tracking = false;
  window.addEventListener('scroll', () => {
    if (tracking) return;
    tracking = true;
    requestAnimationFrame(() => {
      tracking = false;
      track();
    });
  }, { passive: true });
  window.addEventListener('resize', track);
  track();

  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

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
    // Foco radial direccional en tarjetas HUD y tracción magnética en botones/siguiente proyecto
    for (const card of document.querySelectorAll<HTMLElement>('.hud-card')) {
      card.addEventListener('pointermove', (e) => {
        if (reduced.matches) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        card.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
      });
    }
    for (const el of document.querySelectorAll<HTMLElement>('.case .btn, .case-next')) {
      el.addEventListener('pointermove', (e) => {
        if (reduced.matches) return;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        el.style.setProperty('--mag-x', `${((nx - 0.5) * 6).toFixed(1)}px`);
        el.style.setProperty('--mag-y', `${((ny - 0.5) * 6).toFixed(1)}px`);
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--mag-x', '0px');
        el.style.setProperty('--mag-y', '0px');
      });
    }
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
