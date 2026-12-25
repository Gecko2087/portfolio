const root = document.documentElement;
const en = root.lang === 'en';
const themePreference = matchMedia('(prefers-color-scheme: light)');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const themeButton = document.querySelector('#theme-toggle');
const sectionLinks = [...document.querySelectorAll('.header-row nav a')];
const progress = document.querySelector('.reading-progress');
const topLink = document.querySelector('#back-to-top');
let pendingScroll = false;
const canAnimate = () => !motionPreference.matches;
function updateThemeButton() {
  const isLight = (root.dataset.theme ?? (themePreference.matches ? 'light' : 'dark')) === 'light';
  themeButton.textContent = isLight ? '☾' : '☼';
  themeButton.setAttribute('aria-pressed', String(isLight));
  themeButton.setAttribute('aria-label', en ? 'Light theme' : 'Tema claro');
  themeButton.title = en ? (isLight ? 'Switch to dark theme' : 'Switch to light theme')
    : (isLight ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro');
}
themeButton.addEventListener('click', () => {
  root.dataset.theme = themeButton.getAttribute('aria-pressed') === 'true' ? 'dark' : 'light';
  try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
  updateThemeButton();
});
themePreference.addEventListener('change', updateThemeButton);
updateThemeButton();
themeButton.hidden = false;

function updateMotion() {
  const paused = !canAnimate();
  document.body.classList.toggle('motion-paused', paused);
  root.classList.toggle('motion-paused', paused);
}

motionPreference.addEventListener('change', updateMotion);
updateMotion();

const sections = sectionLinks.map(link => document.querySelector(link.hash));
function updateReading() {
  pendingScroll = false;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  const scrolled = maxScroll > 0 ? scrollY / maxScroll : 0;
  progress.style.transform = 'scaleX(' + Math.max(0, Math.min(1, scrolled)) + ')';
  topLink.hidden = scrollY < 560;
  const current = scrolled > .98 ? sections.at(-1) : sections.findLast(section => section.getBoundingClientRect().top <= 170);
  sectionLinks.forEach(link => {
    if (link.hash === '#' + current?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function scheduleReading() {
  if (pendingScroll) return;
  pendingScroll = true;
  requestAnimationFrame(updateReading);
}
window.addEventListener('scroll', scheduleReading, { passive: true });
window.addEventListener('resize', scheduleReading);
updateReading();
topLink.addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#inicio').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: canAnimate() ? 'smooth' : 'instant' });
});
document.querySelectorAll('[data-language]').forEach(link => {
  link.addEventListener('click', () => {
    const current = sectionLinks.find(item => item.hasAttribute('aria-current'));
    const next = new URL(link.href);
    next.hash = current?.hash || location.hash;
    link.href = next.href;
  });
});
