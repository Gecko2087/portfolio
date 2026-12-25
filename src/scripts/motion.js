// A visible switch, on top of the system preference.
const root = document.documentElement;
const button = document.querySelector('#motion-toggle');
if (button) {
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const sync = () => {
    const off = root.dataset.motion === 'off';
    button.setAttribute('aria-pressed', String(off));
    button.hidden = system.matches;
  };
  button.addEventListener('click', () => {
    const off = root.dataset.motion !== 'off';
    if (off) root.dataset.motion = 'off'; else delete root.dataset.motion;
    try { localStorage.setItem('portfolio-motion', off ? 'off' : 'on'); } catch {}
    sync();
  });
  system.addEventListener('change', sync);
  sync();
}
