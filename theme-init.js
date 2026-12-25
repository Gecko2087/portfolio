// Resolve the theme before first paint so every page can rely on data-theme.
(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: light)');
  let saved;
  try { saved = localStorage.getItem('portfolio-theme'); } catch {}
  const chosen = () => saved === 'light' || saved === 'dark';
  const apply = () => { root.dataset.theme = chosen() ? saved : system.matches ? 'light' : 'dark'; };
  apply();
  // The visitor's own choice wins over the system preference, in both directions.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const setMotion = () => {
    let choice;
    try { choice = localStorage.getItem('portfolio-motion'); } catch {}
    root.dataset.motion = choice === 'on' || choice === 'off' ? choice : still.matches ? 'off' : 'on';
  };
  setMotion();
  still.addEventListener('change', setMotion);
  // The opening film plays once per visit, only when someone lands at the top of the home page.
  try {
    if (/^\/(en|index|index\.html|en\.html)?$/.test(location.pathname) && !location.hash && root.dataset.motion === 'on' && !sessionStorage.getItem('portfolio-film')) {
      sessionStorage.setItem('portfolio-film', '1');
      root.dataset.film = '';
    }
  } catch {}
  system.addEventListener('change', () => {
    try { saved = localStorage.getItem('portfolio-theme'); } catch {}
    if (!chosen()) apply();
  });
})();
