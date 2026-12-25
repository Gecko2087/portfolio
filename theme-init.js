// Resolve the theme before first paint so every page can rely on data-theme.
(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: light)');
  let saved;
  try { saved = localStorage.getItem('portfolio-theme'); } catch {}
  const chosen = () => saved === 'light' || saved === 'dark';
  const apply = () => { root.dataset.theme = chosen() ? saved : system.matches ? 'light' : 'dark'; };
  apply();
  try { if (localStorage.getItem('portfolio-motion') === 'off') root.dataset.motion = 'off'; } catch {}
  system.addEventListener('change', () => {
    try { saved = localStorage.getItem('portfolio-theme'); } catch {}
    if (!chosen()) apply();
  });
})();
