// A visible switch. It can turn animation on even when the system asks for less motion.
const root = document.documentElement;
const button = document.querySelector('#motion-toggle');
const en = root.lang === 'en';
const system = matchMedia('(prefers-reduced-motion: reduce)');
const sync = () => {
  const off = root.dataset.motion !== 'on';
  const label = off ? (en ? 'Turn on animations' : 'Activar animaciones') : (en ? 'Turn off animations' : 'Desactivar animaciones');
  button.dataset.off = String(off);
  button.title = label;
  button.setAttribute('aria-label', label);
  button.hidden = false;
};
button.addEventListener('click', () => {
  const on = root.dataset.motion !== 'on';
  try { localStorage.setItem('portfolio-motion', on ? 'on' : 'off'); } catch {}
  root.dataset.motion = on ? 'on' : 'off';
  sync();
  if (!on) return;
  // Start over from the top, so the first thing that moves is the opening.
  try { sessionStorage.removeItem('portfolio-film'); } catch {}
  history.replaceState(null, '', location.pathname);
  history.scrollRestoration = 'manual';
  scrollTo({ top: 0, behavior: 'instant' });
  location.reload();
});
system.addEventListener('change', sync);
sync();
