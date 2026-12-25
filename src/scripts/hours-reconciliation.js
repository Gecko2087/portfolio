import { reconcile, toHundredths } from './billing-engine.js';
import { billing } from '../data/billing-demo.js';

const form = document.querySelector('#billing-form');
const result = document.querySelector('#billing-result');
const en = document.documentElement.lang === 'en';
const days = billing.days[en ? 'en' : 'es'];
const format = new Intl.NumberFormat(en ? 'en-US' : 'es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const show = value => format.format(value / 100);
const signed = value => value === 0 ? '' : (value > 0 ? '+' : '−') + show(Math.abs(value));
const billedInputs = billing.worked.map((_, index) => form.elements.namedItem('billed' + index));
const printedInput = form.elements.namedItem('printed');
const [fixHours, fixTotal, approve] = ['#fix-hours', '#fix-total', '#approve'].map(id => form.querySelector(id));
const scale = document.querySelector('.balance');
let current;
let touched = false;

function say(...sentences) {
  result.replaceChildren(...sentences.filter(Boolean).map(text => Object.assign(document.createElement('p'), { textContent: text })));
}

function explain({ days: gaps, fromHours, fromTotal, difference }) {
  if (difference === 0 && gaps.every(gap => gap === 0)) return [en ? 'Hours and total match. You can approve it.' : 'Las horas y el total coinciden. Ya se puede aprobar.'];
  const list = gaps.flatMap((gap, index) => gap ? [`${en ? days[index] : days[index].toLowerCase()} ${signed(gap)} h`] : []);
  return [
    list.length && (en ? `The hours do not match: ${list.join(', ')}. That changes the amount by ${signed(fromHours) || '0.00'}.` : `Las horas no coinciden: ${list.join(', ')}. Eso cambia el importe en ${signed(fromHours) || '0,00'}.`),
    fromTotal && (en ? `The printed total is ${show(Math.abs(fromTotal))} ${fromTotal > 0 ? 'above' : 'below'} the sum of its own lines. ${list.length ? 'The hours do not explain that.' : 'Recalculate it before approving.'}` : `El total impreso queda ${show(Math.abs(fromTotal))} por ${fromTotal > 0 ? 'encima' : 'debajo'} de la suma de sus propias líneas. ${list.length ? 'Eso no se explica con las horas.' : 'Recalcúlalo antes de aprobar.'}`),
  ];
}

function update() {
  const valid = form.checkValidity();
  if (touched) scale.classList.remove('play');
  current = valid ? reconcile(billing.worked, billedInputs.map(input => toHundredths(input.value)), toHundredths(printedInput.value), billing.terms) : undefined;
  if (current) {
    const gap = current.difference / 100;
    scale.style.setProperty('--tilt', (Math.sign(gap) * Math.min(17, 1.4 + 2.1 * Math.sqrt(Math.abs(gap)))).toFixed(2) * Number(gap !== 0));
    scale.toggleAttribute('data-even', gap <= 0);
  }
  const put = (selector, value) => { form.querySelector(selector).textContent = current ? value() : '—'; };
  form.querySelectorAll('[data-day]').forEach((row, index) => {
    row.toggleAttribute('data-off', Boolean(current?.days[index]));
    row.querySelector('[data-gap]').textContent = current ? signed(current.days[index]) : '—';
  });
  for (const tier of [0, 1]) {
    put(`[data-expected="${tier}"]`, () => show(current.expected.lines[tier].amount));
    put(`[data-invoice="${tier}"]`, () => show(current.invoice.lines[tier].amount));
    put(`[data-line="${tier}"]`, () => signed(current.invoice.lines[tier].amount - current.expected.lines[tier].amount));
  }
  put('[data-expected=total]', () => show(current.expected.total));
  put('#billing-gap', () => signed(current.difference));
  form.querySelector('.total').toggleAttribute('data-off', Boolean(current?.difference));
  const hoursOff = Boolean(current?.days.some(Boolean));
  fixHours.hidden = !hoursOff;
  fixTotal.hidden = !current || hoursOff || current.fromTotal === 0;
  approve.hidden = !current || hoursOff || current.difference !== 0;
  if (current) say(...explain(current));
  else say(en ? 'Use hours from 0 to 24 in quarter-hour steps, and a total with up to two decimals.' : 'Usa horas de 0 a 24 en pasos de un cuarto de hora y un total con hasta dos decimales.');
}

function step(change) {
  touched = true;
  change();
  update();
  (fixTotal.hidden ? approve : fixTotal).focus();
}
fixHours.addEventListener('click', () => step(() => billedInputs.forEach((input, index) => { input.value = (billing.worked[index] / 100).toFixed(2); })));
fixTotal.addEventListener('click', () => step(() => { printedInput.value = (current.invoice.total / 100).toFixed(2); }));
form.addEventListener('input', () => { touched = true; update(); });
form.addEventListener('reset', () => queueMicrotask(update));
form.addEventListener('submit', event => {
  event.preventDefault();
  if (approve.hidden) return;
  say(en ? `Approved for ${show(current.printed)}. In this demo nothing is sent or saved.` : `Aprobada por ${show(current.printed)}. En esta demo no se envía ni se guarda nada.`);
});
update();
