export function initAtmosferaToggle() {
  const button = document.querySelector<HTMLButtonElement>('[data-atmosfera-toggle]');
  if (!button) return;
  const root = document.documentElement;
  function sync() {
    const day = root.dataset.atmosfera === 'day';
    const title = day ? 'Activar modo oscuro' : 'Activar modo claro';
    button!.title = title;
    button!.setAttribute('aria-label', title);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', day ? '#F5FBFA' : '#070b0b');
  }
  sync();
  button.hidden = false;
  button.onclick = () => {
    const change = () => {
      const next = root.dataset.atmosfera === 'day' ? 'night' : 'day';
      root.dataset.atmosfera = next;
      try {
        localStorage.setItem('cv-atmosfera', next);
      } catch {}
      sync();
      window.dispatchEvent(new Event('cv:atmosfera-change'));
    };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return change();
    const { left, top, width, height } = button.getBoundingClientRect();
    const cx = left + width / 2;
    const cy = top + height / 2;
    const radius = Math.hypot(
      Math.max(cx, window.innerWidth - cx),
      Math.max(cy, window.innerHeight - cy),
    );
    root.style.setProperty('--vt-x', `${cx}px`);
    root.style.setProperty('--vt-y', `${cy}px`);
    root.style.setProperty('--vt-r', `${Math.ceil(radius)}px`);
    root.dataset.vtKind = 'atmosfera';
    const transition = document.startViewTransition(change);
    transition.finished.finally(() => {
      delete root.dataset.vtKind;
    });
  };
}
