export function initChoreography() {
  const header = document.querySelector<HTMLElement>('.top');
  if (!header) return;
  const toggle = header.querySelector<HTMLButtonElement>('[data-menu]');
  const menu = header.querySelector('nav');
  const anchors = menu ? [...menu.querySelectorAll<HTMLAnchorElement>('[data-nav]')] : [];
  const sections = anchors.map((a) => document.getElementById(a.dataset.nav ?? ''));
  const meter = header.querySelector<HTMLElement>('[data-scroll-meter]');

  if (toggle) {
    const setOpen = (open: boolean, focusFirst = false) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      if (open && focusFirst) {
        anchors[0]?.focus();
      }
    };
    toggle.hidden = false;
    setOpen(false);
    toggle.onclick = () => {
      const willOpen = toggle.getAttribute('aria-expanded') !== 'true';
      setOpen(willOpen, willOpen);
    };
    document.addEventListener('click', (e) => {
      if (!header.contains(e.target as Node)) setOpen(false);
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
    anchors.forEach((a) => a.addEventListener('click', () => setOpen(false)));
    matchMedia('(max-width: 900px)').addEventListener('change', () => setOpen(false));
  }

  function track() {
    header!.classList.toggle('solid', scrollY > 12);
    if (meter) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      meter.style.transform = `scaleX(${progress})`;
    }
    let activeIdx = -1;
    sections.forEach((s, i) => {
      if (s && s.getBoundingClientRect().top < innerHeight * 0.4) activeIdx = i;
    });
    anchors.forEach((a, i) => {
      if (i === activeIdx) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }

  let queued = false;
  window.addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        track();
      });
    },
    { passive: true },
  );
  window.addEventListener('resize', track);
  track();

  const statusEl = document.querySelector<HTMLElement>('[data-copy-status]');
  const copyButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-copy-email]')];
  copyButtons.forEach((btn) => {
    const originalLabel = btn.textContent?.trim() || 'Copiar correo';
    let resetTimer = 0;
    btn.addEventListener('click', async () => {
      const email = btn.dataset.copyEmail ?? '';
      if (!email) return;
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch {
          copied = false;
        }
      }
      if (copied) {
        btn.textContent = 'Correo copiado';
        if (statusEl) statusEl.textContent = `Correo copiado al portapapeles: ${email}`;
      } else {
        if (statusEl) statusEl.textContent = `Copia manualmente este correo: ${email}`;
      }
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        btn.textContent = originalLabel;
      }, 2200);
    });
  });
}
