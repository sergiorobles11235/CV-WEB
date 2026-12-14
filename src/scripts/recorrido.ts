export const limitar = (n: number) => Math.max(0, Math.min(1, n));
export function tramo(inicio: number, fin: number, p: number) {
  const s = limitar((p - inicio) / (fin - inicio));
  return s * s * (3 - 2 * s);
}

// Keep native scrolling and fragment links. Position, not time, selects each frame.
export function recorrido(
  section: HTMLElement,
  render: (progress: number, reduced: boolean) => void,
  pinned = true,
) {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = section.querySelector<HTMLElement>('[data-stage]');
  let frame = 0;
  let previous = -1;
  function refresh() {
    frame = 0;
    const rect = section.getBoundingClientRect();
    const length = stage ? rect.height - stage.offsetHeight : 0;
    const p =
      pinned && length > 0
        ? limitar(-rect.top / length)
        : limitar((innerHeight - rect.top) / (innerHeight + rect.height));
    if (p === previous) return;
    previous = p;
    render(p, preference.matches);
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }
  function invalidate() {
    previous = -1;
    queue();
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', invalidate);
  window.addEventListener('pageshow', invalidate);
  preference.addEventListener('change', invalidate);
  new ResizeObserver(invalidate).observe(section);
  refresh();
}
