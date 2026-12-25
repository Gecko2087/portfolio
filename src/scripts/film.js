// The film covers the page while the 3D line loads, plays for about four seconds and hands over to it.
const root = document.documentElement;
const film = document.querySelector('#film');
const narrow = innerWidth < 700;
// Narrow screens use a tighter stage, so the text stays readable.
const wide = narrow ? 620 : 1000, left = (1000 - wide) / 2;

function finish() {
  if (!('film' in root.dataset)) return;
  delete root.dataset.film;
  film.remove();
  dispatchEvent(new Event('film-end'));
}

async function play() {
  const sheet = film.querySelector('.film-sheet');
  film.style.setProperty('--k', Math.min(innerWidth * .9 / wide, innerHeight * .64 / 560, 1.25));
  sheet.style.width = wide + 'px';
  sheet.style.transform = `translateX(${left}px)`;
  // Building the 3D line blocks the page for a moment. Let it finish first, so the film never stutters.
  const machine = new Promise(done => { addEventListener('machine-ready', done, { once: true }); setTimeout(done, 2500); });
  const [{ gsap }] = await Promise.all([import('gsap'), machine]);
  if (!('film' in root.dataset)) return;
  film.classList.add('is-playing');

  const $ = selector => film.querySelector(selector);
  const bars = [...film.querySelectorAll('.bar')];
  const words = [...film.querySelectorAll('.film-words span')];
  const all = selector => bars.map(bar => bar.querySelector(selector)).filter(Boolean);
  const packet = $('.film-packet'), server = $('.film-server'), hot = bars[5];
  const box = (x, y, width, height) => ({ x, y, width, height });
  const code = bars.map((_, i) => box(34, 40 + i * 78, wide - 60, 56));
  const w = narrow ? 560 : 620;
  const ui = [box(0, 0, w, 64), box(30, 92, w * .5, 44), box(30, 158, w * .5, 62), box(30, 236, w * .5, 62), box(w * .5 + 56, 92, w * .5 - 86, 288), box(30, 318, w * .5, 62)];
  const table = bars.map((_, i) => box(24, 22 + i * 72, 672, 60));
  const small = bars.map((_, i) => box(16, 14 + i * 72, 588, 60));
  const rows = narrow ? small : table;
  const dark = '#304c58', field = '#0f242e', paper = '#eef3ef';
  const word = (index, at) => {
    tl.fromTo(words[index], { opacity: 0, yPercent: 38, fontStretch: '70%' }, { opacity: 1, yPercent: 0, fontStretch: '104%', duration: .34, ease: 'power3.out' }, at);
    if (index) tl.to(words[index - 1], { opacity: 0, yPercent: -38, duration: .2, ease: 'power2.in' }, at - .08);
  };
  const shape = (target, at, stagger = .025) => bars.forEach((bar, i) => tl.to(bar, { ...target[i], duration: .5, ease: 'expo.inOut' }, at + i * stagger));

  gsap.set(bars, { x: i => code[i].x, y: i => code[i].y, width: i => code[i].width, height: i => code[i].height });
  gsap.set(sheet, { x: left, width: wide, height: 520 });
  const tl = gsap.timeline({ onComplete: finish });

  // Code
  word(0, 0);
  all('.code').forEach((line, i) => tl.to(line, { clipPath: 'inset(0 0% 0 0)', duration: .16, ease: `steps(${10 + i})` }, .12 + i * .1));

  // Interface
  word(1, .98);
  tl.to(all('.code'), { opacity: 0, duration: .16 }, .92);
  shape(ui, .95);
  tl.to(sheet, { width: w, height: 410, x: (1000 - w) / 2, y: 50, duration: .5, ease: 'expo.inOut' }, .95)
    .to(bars[0], { backgroundColor: dark, borderRadius: 0, duration: .3 }, 1).to([bars[2], bars[3]], { backgroundColor: field, duration: .3 }, 1).to(bars[4], { backgroundColor: '#456875', duration: .3 }, 1)
    .to(hot, { backgroundColor: '#f0b04a', color: '#1d1503', duration: .3 }, 1)
    .to(all('.ui'), { opacity: 1, duration: .2, stagger: .04 }, 1.3)
    .to(hot, { scale: .93, duration: .1, yoyo: true, repeat: 1 }, 1.68);

  // API: the button's data leaves for the server and comes back
  const start = { x: narrow ? 330 : 270, y: 370 }, hit = { x: narrow ? 600 : 740, y: 258 };
  word(2, 1.86);
  tl.to(sheet, { x: narrow ? 205 : 40, y: 66, scale: narrow ? .52 : .82, transformOrigin: '0 50%', duration: .42, ease: 'expo.inOut' }, 1.78)
    .fromTo(server, { opacity: 0, x: 160 }, { opacity: 1, x: narrow ? -140 : 0, scale: narrow ? .8 : 1, duration: .42, ease: 'expo.out' }, 1.86)
    .fromTo(packet, { ...start, opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .12 }, 1.98)
    .to(packet, { ...hit, duration: .34, ease: 'power3.in' }, 2.06)
    .call(() => server.classList.add('is-busy'), [], 2.4)
    .to(server, { x: narrow ? -124 : 18, duration: .07, yoyo: true, repeat: 1 }, 2.4)
    .set(packet.querySelector('.out'), { opacity: 0 }, 2.44).set(packet.querySelector('.back'), { opacity: 1 }, 2.44)
    .to(packet, { ...start, duration: .34, ease: 'power3.out' }, 2.5);

  // Data: the new row lands in the table
  word(3, 2.78);
  tl.to(all('.ui'), { opacity: 0, duration: .12 }, 2.7).to(server, { opacity: 0, x: 240, duration: .3, ease: 'power2.in' }, 2.72).to(packet, { opacity: 0, scale: 1.6, duration: .16 }, 2.8);
  shape(rows, 2.74);
  const rowWide = rows[0].width + 2 * rows[0].x;
  tl.to(sheet, { x: (1000 - rowWide) / 2, y: 20, width: rowWide, height: 470, scale: 1, duration: .5, ease: 'expo.inOut' }, 2.74)
    .to(bars.slice(1, 5), { backgroundColor: '#213c48', borderRadius: 7, duration: .3 }, 2.8)
    .to(all('.row'), { opacity: 1, duration: .18, stagger: .035 }, 3.02);

  // The table is a report: it turns to paper and drops onto the belt
  tl.to(sheet, { backgroundColor: paper, duration: .22 }, 3.56).to(bars.slice(0, 5), { backgroundColor: '#eef3ef00', color: '#12252f', duration: .22 }, 3.56)
    .to(words[3], { opacity: 0, yPercent: -38, duration: .22, ease: 'power2.in' }, 3.62)
    .to(sheet, { rotationX: 58, rotationZ: -24, scale: .5, y: 90, transformOrigin: '50% 50%', duration: .5, ease: 'power2.in' }, 3.66)
    .to(film.querySelector('.film-back'), { opacity: 0, duration: .32 }, 3.82)
    .to(film.querySelector('.film-skip'), { opacity: 0, duration: .15 }, 3.7)
    .to(sheet, { opacity: 0, duration: .12 }, 4.06);

  fastForward = () => tl.tweenTo(tl.duration(), { duration: .25, ease: 'none', onComplete: finish });
}

// Any sign of impatience ends it, and so does leaving the tab.
let fastForward = finish;
function listen() {
  const skip = () => fastForward();
  film.addEventListener('click', skip, { once: true });
  for (const type of ['keydown', 'wheel', 'touchmove']) addEventListener(type, skip, { once: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); }, { once: true });
}

if ('film' in root.dataset) { listen(); play().catch(finish); }
