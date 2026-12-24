/* Tells a demo when it can be seen. The cards are sticky, so one can be on screen and still be under the next card. */
export function watch(el, amount, onChange) {
  const next = el.closest('.stage').nextElementSibling;
  let inView = false, covered = false, was = null;
  const tell = () => {
    const shown = inView && !covered && !document.hidden;
    if (shown !== was) onChange(was = shown);
  };
  const own = new IntersectionObserver(([e]) => { inView = e.isIntersecting && e.intersectionRatio >= amount; tell(); }, { threshold: amount });
  const above = new IntersectionObserver(([e]) => { covered = e.isIntersecting; tell(); }, { rootMargin: '0px 0px -70% 0px' });
  own.observe(el);
  if (next) above.observe(next);
  document.addEventListener('visibilitychange', tell);
  return () => { own.disconnect(); above.disconnect(); document.removeEventListener('visibilitychange', tell); };
}
