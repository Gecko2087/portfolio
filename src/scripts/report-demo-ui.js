import { buildReport, deliver, toCsv } from './report-engine.js';
import { demo, period, scenarios } from '../data/report-demo.js';

const bench = document.querySelector('#report-demo');
const loom = document.querySelector('.loom');
const en = bench.dataset.lang === 'en';
const files = demo[en ? 'en' : 'es'];
const find = selector => bench.querySelector(selector);
const inputs = Object.fromEntries([...bench.querySelectorAll('[data-source]')].map(input => [input.dataset.source, input]));
const buttons = [...bench.querySelectorAll('[data-scenario]')];
const verdict = find('#report-verdict');
const status = find('#report-status');
const detail = find('#report-detail');
const issues = find('#report-issues');
const balance = find('#report-balance');
const rows = find('#report-rows');
const table = find('.bench-table');
const log = find('#report-log');
const emptyLog = log.innerHTML;
const deliverButton = find('#report-deliver');
const downloadButton = find('#report-download');
const number = new Intl.NumberFormat(en ? 'en' : 'es-AR', { maximumFractionDigits: 2 });

const text = en ? {
  ready: ['Ready to deliver', 'The three files arrived and every row checks out.'],
  readyDuplicates: ['Ready to deliver', 'Identical repeated rows were left out, so the totals did not change.'],
  held: ['On hold, nobody receives it', 'Fix the files on this page and the check runs again.'],
  failed: ['Delivery failed', 'The mail server did not respond in this example. The period was not logged as delivered, so you can retry.'],
  delivered: ['Delivered', 'Press the button again to check that it is not sent twice.'],
  unchanged: ['Already delivered, not sent again', 'The data matches the delivered version.'],
  corrected: ['Correction delivered', 'The data changed after the first delivery, so it went out as a new version.'],
  deliver: 'Deliver report', retry: 'Retry delivery',
  line: 'line', lines: 'lines',
  balance: t => `${t.read} rows read = ${t.used} used + ${t.duplicates} repeated + ${t.rejected} rejected`,
  log: {
    held: 'On hold. Nothing was sent.', failed: 'Failed attempt. Not logged as delivered.',
    delivered: 'Delivered, version 1.', unchanged: v => `No changes since version ${v}. Not sent.`, corrected: v => `Correction delivered, version ${v}.`,
  },
  codes: {
    MISSING: 'the file is empty or did not arrive', BAD_HEADER: 'the columns changed', TOO_LARGE: 'the file is larger than this demo accepts',
    COLUMNS: 'the number of columns is wrong', EMPTY: 'the ID or the agent is missing', PERIOD: 'the date belongs to another day',
    NUMBER: 'the value is not a valid number', CONFLICT: 'this ID already exists with different data', NO_SHIFT: 'this agent has no shift that day',
  },
} : {
  ready: ['Listo para entregar', 'Llegaron los tres archivos y todas las filas pasaron el control.'],
  readyDuplicates: ['Listo para entregar', 'Las filas repetidas e idénticas quedaron afuera, así que los totales no cambiaron.'],
  held: ['Retenido, nadie lo recibe', 'Corrige los archivos en esta página y el control se repite.'],
  failed: ['Falló el envío', 'En este ejemplo el servidor de correo no respondió. El período no quedó registrado como entregado y se puede reintentar.'],
  delivered: ['Entregado', 'Pulsa el botón otra vez para comprobar que no se envía dos veces.'],
  unchanged: ['Ya estaba entregado, no se reenvía', 'Los datos coinciden con la versión entregada.'],
  corrected: ['Corrección entregada', 'Los datos cambiaron después de la primera entrega y salieron como una versión nueva.'],
  deliver: 'Entregar informe', retry: 'Reintentar envío',
  line: 'línea', lines: 'líneas',
  balance: t => `${t.read} filas leídas = ${t.used} usadas + ${t.duplicates} repetidas + ${t.rejected} rechazadas`,
  log: {
    held: 'Retenido. No se envió nada.', failed: 'Intento fallido. No quedó como entregado.',
    delivered: 'Entregado, versión 1.', unchanged: v => `Sin cambios desde la versión ${v}. No se envió.`, corrected: v => `Corrección entregada, versión ${v}.`,
  },
  codes: {
    MISSING: 'el archivo está vacío o no llegó', BAD_HEADER: 'cambiaron las columnas', TOO_LARGE: 'el archivo supera el límite de esta demo',
    COLUMNS: 'la cantidad de columnas no coincide', EMPTY: 'falta el ID o el agente', PERIOD: 'la fecha es de otro día',
    NUMBER: 'el valor no es un número válido', CONFLICT: 'este ID ya existe con otros datos', NO_SHIFT: 'este agente no tiene turno ese día',
  },
};

let ledger = new Map();
let failures = 0;
let report;

function selectLine(kind, line) {
  const input = inputs[kind];
  const lines = input.value.split('\n');
  const start = lines.slice(0, line - 1).reduce((sum, item) => sum + item.length + 1, 0);
  input.focus();
  input.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
}

function showStatus(state, copy = state) {
  verdict.dataset.state = state;
  // Avoid announcing the same heading again on every keystroke.
  if (status.textContent !== text[copy][0]) status.textContent = text[copy][0];
  detail.textContent = text[copy][1];
  deliverButton.textContent = state === 'failed' ? text.retry : text.deliver;
}

function describe({ code, kind, line }) {
  const place = files.names[kind] + (line ? `, ${text.line} ${line}` : '');
  return `${place}: ${text.codes[code]}`;
}

function check() {
  report = buildReport({ period, headers: files.headers, texts: Object.fromEntries(Object.entries(inputs).map(([kind, input]) => [kind, input.value])) });
  const held = report.blockers.length > 0;
  showStatus(held ? 'held' : 'ready', held ? 'held' : report.totals.duplicates ? 'readyDuplicates' : 'ready');

  issues.replaceChildren(...report.blockers.slice(0, 6).map(blocker => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = describe(blocker);
    button.addEventListener('click', () => selectLine(blocker.kind, blocker.line ?? 1));
    item.append(button);
    return item;
  }));
  for (const [kind, input] of Object.entries(inputs)) {
    const problem = report.blockers.some(blocker => blocker.kind === kind);
    input.closest('.bench-file').dataset.problem = String(problem);
    input.setAttribute('aria-invalid', String(problem));
  }

  const kinds = ['sales', 'shifts', 'calls'];
  const thread = kinds.findIndex(kind => report.blockers.some(blocker => blocker.kind === kind));
  // A file that never arrived opens a hole; a bad line only spoils one band of the cloth.
  const snagged = thread >= 0 && report.blockers.filter(blocker => blocker.kind === kinds[thread]).every(blocker => blocker.line);
  if (loom) {
    delete loom.dataset.missing;
    delete loom.dataset.snag;
    if (thread >= 0) { loom.classList.remove('play'); loom.dataset[snagged ? 'snag' : 'missing'] = thread + 1; }
  }

  balance.textContent = text.balance(report.totals);
  if (report.totals.duplicates) {
    const mark = document.createElement('mark');
    mark.textContent = Object.keys(inputs).map(kind => {
      const found = report.duplicates.filter(item => item.kind === kind).map(item => item.line);
      return found.length && `${files.names[kind]}, ${found.length > 1 ? text.lines : text.line} ${found.join(', ')}`;
    }).filter(Boolean).join(' · ');
    balance.append(' ', mark);
  }
  table.dataset.stale = String(held);
  downloadButton.disabled = held;
  rows.replaceChildren(...report.table.map(agent => {
    const row = document.createElement('tr');
    row.append(...[agent.agent, agent.hours, agent.calls, agent.minutes, agent.sales, agent.amount].map(value => {
      const cell = document.createElement('td');
      cell.textContent = typeof value === 'number' ? number.format(value) : value;
      return cell;
    }));
    return row;
  }));
}

function clearLedger() {
  ledger = new Map();
  log.innerHTML = emptyLog;
}

function load(name) {
  const texts = scenarios[name](files.texts);
  for (const [kind, input] of Object.entries(inputs)) {
    input.value = texts[kind];
    input.rows = Math.max(3, texts[kind].split('\n').length);
  }
  failures = name === 'retry' ? 1 : 0;
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scenario === name)));
  clearLedger();
  check();
}

deliverButton.addEventListener('click', () => {
  const result = deliver(report, ledger, () => failures-- <= 0);
  if (failures < 0) failures = 0;
  if (result.status !== 'held') showStatus(result.status);
  if (!log.dataset.used || log.innerHTML === emptyLog) log.replaceChildren();
  log.dataset.used = 'true';
  const entry = document.createElement('li');
  const message = text.log[result.status];
  entry.textContent = typeof message === 'function' ? message(result.version) : message;
  log.append(entry);
});

downloadButton.addEventListener('click', () => {
  const header = [...table.querySelectorAll('th')].map(cell => cell.textContent);
  const csv = toCsv(header, report.table.map(row => [row.agent, row.hours, row.calls, row.minutes, row.sales, row.amount]));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  link.download = (en ? 'report-' : 'informe-') + period + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

buttons.forEach(button => button.addEventListener('click', () => load(button.dataset.scenario)));
Object.values(inputs).forEach(input => input.addEventListener('input', check));
find('#report-reset').addEventListener('click', () => load('duplicate'));
load('duplicate');
