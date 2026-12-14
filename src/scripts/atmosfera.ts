export function initAtmosferaToggle() {
  const button = document.querySelector<HTMLButtonElement>('[data-atmosfera-toggle]');
  if (!button) return;
  const root = document.documentElement;
  function sync() {
    const day = root.dataset.atmosfera === 'day';
    const title = day ? 'Activar modo oscuro' : 'Activar modo claro';
    button!.title = title;
    button!.setAttribute('aria-label', title);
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
    root.style.setProperty('--vt-x', left + width / 2 + 'px');
    root.style.setProperty('--vt-y', top + height / 2 + 'px');
    root.dataset.vtKind = 'atmosfera';
    const transition = document.startViewTransition(change);
    transition.finished.finally(() => {
      delete root.dataset.vtKind;
    });
  };
}
