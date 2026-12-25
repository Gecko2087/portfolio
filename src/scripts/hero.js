import { faults } from '../data/hero-faults.js';

const stage = document.querySelector('#machine');
const canvas = stage.querySelector('canvas');
const panel = stage.querySelector('#machine-panel');
const message = stage.querySelector('#machine-message');
const buttons = [...panel.querySelectorAll('button')];
const lang = document.documentElement.lang === 'en' ? 'en' : 'es';
const root = document.documentElement;
const calm = () => root.dataset.motion !== 'on';
const film = 'film' in root.dataset ? new Promise(done => addEventListener('film-end', done, { once: true })) : undefined;
let index = 0;

function ask(focus) {
  message.textContent = faults[index].found[lang];
  stage.dataset.state = 'asking';
  for (const button of buttons) button.disabled = false;
  if (focus) buttons[0].focus({ preventScroll: true });
}

async function start() {
  const { createMachine } = await import('./hero-machine.js');
  const machine = createMachine(canvas, { calm, onReady: () => { stage.dataset.ready = ''; } });
  panel.hidden = false;
  for (const button of buttons) button.addEventListener('click', async () => {
    const decision = button.dataset.decision;
    const focused = panel.contains(document.activeElement);
    for (const item of buttons) item.disabled = true;
    message.textContent = faults[index][decision === 'held' ? 'fixed' : 'passed'][lang];
    stage.dataset.state = decision;
    index = (index + 1) % faults.length;
    if (decision === 'passed') machine.raise(true);
    await machine.go(decision, faults[index].kind);
    ask(focused);
  });
  if (film) {
    machine.zoom(2.3);
    dispatchEvent(new Event('machine-ready'));
    await film;
    await machine.pullBack();
  }
  await machine.go('', faults[0].kind);
  ask(false);
}

// The poster stays if WebGL is unavailable.
const begin = () => start().catch(() => { panel.hidden = true; delete stage.dataset.ready; });
if (film) begin(); else if ('requestIdleCallback' in window) requestIdleCallback(begin, { timeout: 1200 }); else setTimeout(begin, 200);
