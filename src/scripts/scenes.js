// Scenes play once when they come into view and again when the pointer returns to them.
const scenes = [...document.querySelectorAll('.scn')];
const driven = ['quiet', 'tilt', 'weave', 'state', 'play'];
for (const item of document.querySelectorAll('.scn [data-d]')) item.style.setProperty('--d', item.dataset.d);
const play = scene => { scene.classList.remove('play'); void scene.getBoundingClientRect(); scene.classList.add('play'); };
const seen = new IntersectionObserver(entries => entries.forEach(entry => {
  if (!entry.isIntersecting) return;
  seen.unobserve(entry.target);
  if (entry.target.dataset.live === 'quiet') return;
  play(entry.target);
  // Scenes driven by the demo let go of their opening animation, so the demo can move them.
  if (driven.includes(entry.target.dataset.live)) setTimeout(() => entry.target.classList.remove('play'), 4600);
}), { threshold: .3 });
for (const scene of scenes) {
  scene.classList.add('ready');
  seen.observe(scene);
  let last = 0;
  scene.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || event.timeStamp - last < 5000 || !scene.classList.contains('play') || driven.includes(scene.dataset.live)) return;
    last = event.timeStamp;
    play(scene);
  });
}

const replay = document.querySelector('[data-replay]');
if (replay && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  replay.hidden = false;
  replay.addEventListener('click', () => play(document.querySelector('.scn')));
}
