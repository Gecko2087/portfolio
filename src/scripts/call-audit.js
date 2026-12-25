import { lines, criteria, flawed, levels } from '../data/call-demo.js';

const lang = document.documentElement.lang === 'en' ? 'en' : 'es';
const en = lang === 'en';
const form = document.querySelector('#call-review');
const reason = form.querySelector('#call-reason');
const score = form.querySelector('#call-score');
const feedback = form.querySelector('#call-feedback');
const historyBox = form.querySelector('#call-history-box');
const history = form.querySelector('#call-history');
const turns = [...form.querySelectorAll('.turn')];
const calm = () => document.documentElement.dataset.motion !== 'on';
const ratings = () => criteria.map((_, index) => Number(form.elements.namedItem('rating' + index).value));
const mark = index => turns.forEach((turn, position) => turn.toggleAttribute('data-marked', position === index));

function showLine(index, focus) {
  mark(index);
  showOnPhone(index);
  turns[index].scrollIntoView({ block: 'center', behavior: calm() ? 'instant' : 'smooth' });
  if (focus) turns[index].querySelector('button').focus({ preventScroll: true });
}

form.querySelectorAll('[data-cite]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  showLine(Number(link.dataset.cite), true);
}));
form.querySelectorAll('[data-line]').forEach(button => button.addEventListener('click', () => {
  const index = Number(button.dataset.line);
  const quote = `${lines[index].time} «${lines[index].text[lang]}»`;
  mark(index);
  if (!reason.value.includes(quote)) reason.value = `${reason.value.trimEnd()}${reason.value.trim() ? '\n' : ''}${quote}`.slice(0, 400);
  feedback.textContent = en ? `Line ${lines[index].time} added to your reason.` : `Frase de ${lines[index].time} sumada al motivo.`;
}));

form.addEventListener('change', event => {
  if (event.target.type !== 'radio') return;
  score.value = `${ratings().reduce((sum, value) => sum + value, 0)} / ${criteria.length * 2}`;
  feedback.textContent = '';
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const values = ratings();
  const changed = criteria.filter((_, index) => values[index] !== 2);
  if (changed.length && !reason.value.trim()) {
    feedback.textContent = en ? 'You changed the suggestion. Write why, or click the line that shows it.' : 'Cambiaste la sugerencia. Escribe por qué o haz clic en la frase que lo muestra.';
    reason.focus();
    return;
  }
  const item = document.createElement('li');
  const names = changed.map(criterion => criterion.name[lang]).join(', ');
  item.textContent = `${score.value}. ${changed.length ? (en ? `Changed: ${names}. ` : `Cambió: ${names}. `) + reason.value.trim() : (en ? 'Confirmed as suggested.' : 'Confirmada como venía sugerida.')}`;
  history.prepend(item);
  historyBox.hidden = false;
  if (values[flawed.criterion] === 2) {
    showLine(flawed.line);
    feedback.textContent = en
      ? 'Confirmed, but look at 00:52. The caller no longer uses that number and nobody corrects it, so they won’t hear about the visit. The quote was real. It was missing the next line.'
      : 'Confirmada, pero mira 00:52. El cliente ya no usa ese número y nadie lo corrige: el aviso de la visita no le va a llegar. La cita era real, pero le faltaba la frase siguiente.';
  } else {
    feedback.textContent = en
      ? 'Confirmed. You caught it: at 00:52 the caller rejects the number and the agent never corrects it. The suggestion only quoted the line before.'
      : 'Confirmada. Lo encontraste: en 00:52 el cliente descarta ese número y la agente no lo corrige. La sugerencia citaba solo la frase anterior.';
  }
});

form.addEventListener('reset', () => {
  mark(-1);
  history.replaceChildren();
  historyBox.hidden = true;
  feedback.textContent = '';
  score.value = `${criteria.length * 2} / ${criteria.length * 2}`;
});
if (/^#line-\d+$/.test(location.hash) && turns[Number(location.hash.slice(6))]) mark(Number(location.hash.slice(6)));

// Second opinion from a real model. It never changes the visitor's own scores.
const box = form.querySelector('[data-model-box]');
const ask = box.querySelector('#call-ask');
const status = box.querySelector('#call-ai-status');
const list = box.querySelector('#call-ai');
let opinion;
function showOpinion() {
  if (!opinion) return;
  const mine = ratings();
  list.replaceChildren(...opinion.results.map((result, index) => {
    const item = document.createElement('li');
    const title = document.createElement('b');
    title.textContent = `${criteria[index].name[lang]}: ${levels[lang][result.level].toLowerCase()}`;
    const link = document.createElement('a');
    link.href = '#line-' + result.line;
    link.textContent = lines[result.line].time;
    link.addEventListener('click', event => { event.preventDefault(); showLine(result.line, true); });
    item.toggleAttribute('data-differs', result.level !== mine[index]);
    item.append(title, ` ${result.reason} `, link);
    return item;
  }));
  const total = opinion.results.reduce((sum, result) => sum + result.level, 0);
  const apart = opinion.results.filter((result, index) => result.level !== mine[index]).length;
  status.textContent = en
    ? `${opinion.model} gives it ${total} out of ${criteria.length * 2}. ${apart ? `It disagrees with your current score on ${apart} of ${criteria.length} criteria.` : 'It agrees with your current score.'}`
    : `${opinion.model} le da ${total} de ${criteria.length * 2}. ${apart ? `No coincide con tu calificación actual en ${apart} de ${criteria.length} criterios.` : 'Coincide con tu calificación actual.'}`;
}
ask.addEventListener('click', async () => {
  ask.disabled = true;
  status.textContent = en ? 'Reading the call…' : 'Leyendo la llamada…';
  try {
    const response = await fetch('/api/call-audit?lang=' + lang, { method: 'POST', signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(response.status);
    opinion = await response.json();
    showOpinion();
    ask.hidden = true;
  } catch (failure) {
    status.textContent = failure.message === '429'
      ? (en ? 'Too many requests right now. Try again in a minute.' : 'Hay muchos pedidos en este momento. Prueba de nuevo en un minuto.')
      : (en ? 'The AI didn’t answer. You can finish the assessment without it, or try again.' : 'La IA no respondió. Puedes terminar la evaluación sin ella o probar de nuevo.');
    ask.disabled = false;
  }
});
form.addEventListener('change', showOpinion);
form.addEventListener('reset', () => setTimeout(showOpinion));
box.hidden = false;

// Silent playback: the transcript moves along the phone's display at five times the original pace.
const player = form.querySelector('#call-play');
const phone = document.querySelector('.phone');
const [clock, ...screen] = ['#phone-clock', '#phone-said', '#phone-said-2'].map(id => phone.querySelector(id));
const label = player.textContent;
const seconds = lines.map(item => item.time.split(':').reduce((total, part) => total * 60 + Number(part), 0));
const end = seconds.at(-1) + 5;
let timer;

function showOnPhone(index) {
  phone.classList.remove('play');
  clock.textContent = lines[index].time;
  const words = lines[index].text[lang].split(' ');
  const rows = [''];
  for (const word of words) if ((rows.at(-1) + ' ' + word).trim().length > 16) rows.push(word); else rows[rows.length - 1] = (rows.at(-1) + ' ' + word).trim();
  screen[0].textContent = rows[0];
  screen[1].textContent = (rows[1] ?? '') + (rows.length > 2 ? '…' : '');
  phone.querySelector('.head').style.transform = `translateX(${Math.round(seconds[index] / end * 588)}px)`;
}
function stop() {
  clearTimeout(timer);
  timer = undefined;
  player.textContent = label;
  turns.forEach(turn => turn.removeAttribute('data-now'));
}
function playFrom(index) {
  turns.forEach((turn, position) => turn.toggleAttribute('data-now', position === index));
  showOnPhone(index);
  timer = setTimeout(() => index + 1 < lines.length ? playFrom(index + 1) : stop(), ((seconds[index + 1] ?? end) - seconds[index]) * 200 + 500);
}
player.addEventListener('click', () => {
  if (timer) { stop(); return; }
  player.textContent = player.dataset.stop;
  playFrom(0);
});
player.hidden = false;
