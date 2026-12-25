const en = document.documentElement.lang === 'en';
const lang = en ? 'en' : 'es';
const word = (es, english) => en ? english : es;
const names = { a: word('Ejemplo A', 'Sample A'), b: word('Ejemplo B', 'Sample B') };
const find = selector => document.querySelector(selector);
const form = find('#document-ack');
const reader = find('#document-reader');
const pdf = find('#document-pdf');
const status = find('#document-status');
const gesture = find('#document-gesture');
const ownerName = find('#document-name');
const intent = find('#document-intent');
const roles = [...document.querySelectorAll('[data-document-role]')];
const confirm = find('#documents-confirm');
let role, published, records, history, selected, hasMark;

function fresh() {
  role = 'admin';
  published = false;
  records = [1, 2].map(id => ({ id, owner: 'a', opened: false, acknowledged: false }));
  history = [];
  clearReader();
  show();
}

const documentTitle = record => word('Recibo ficticio ', 'Fictional payslip ') + record.id;
const pdfPath = record => '/document-demo/payslip-' + record.id + '-' + lang + '.pdf';
const normalize = name => name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase(lang);
const owned = record => published && role !== 'admin' && record.owner === role;

function clearReader() {
  selected = undefined;
  hasMark = false;
  reader.hidden = true;
  form.reset();
  gesture.setAttribute('aria-pressed', 'false');
  pdf.replaceChildren();
  pdf.hidden = true;
  status.textContent = '';
}

function add(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function selectRecord(record) {
  if (!owned(record)) return;
  clearReader();
  selected = record;
  reader.hidden = false;
  find('#document-reader-title').textContent = documentTitle(record) + ' · ' + names[role];
  const preview = add(pdf, 'iframe', '');
  preview.title = documentTitle(record);
  preview.src = pdfPath(record);
  const link = add(pdf, 'a', word('Abrir PDF ficticio en otra pestaña', 'Open fictional PDF in another tab'));
  link.className = 'text-link';
  link.href = pdfPath(record);
  link.target = '_blank';
  link.rel = 'noopener';
  pdf.hidden = false;
  if (!record.opened) history.push(documentTitle(record) + ' · ' + word('PDF abierto', 'PDF opened'));
  record.opened = true;
  form.hidden = record.acknowledged;
}

function show() {
  const admin = role === 'admin';
  roles.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.documentRole === role)));
  find('#document-view').textContent = admin ? word('Lote de Administración', 'Administration batch') : names[role];
  confirm.hidden = !admin || published;
  const list = find('#document-list');
  list.replaceChildren();
  const visible = admin ? records : records.filter(owned);
  if (!visible.length) add(list, 'li', word('No hay documentos publicados para este perfil.', 'There are no published documents for this profile.'));
  for (const record of visible) {
    const item = add(list, 'li', '');
    add(item, 'strong', documentTitle(record));
    add(item, 'p', record.acknowledged ? word('Acuse registrado', 'Acknowledgment recorded')
      : published ? word('Pendiente de acuse', 'Awaiting acknowledgment') : word('Pendiente de publicar', 'Awaiting publication'));
    if (admin && !published) {
      const label = add(item, 'label', word('Asignación ', 'Assignment '));
      const select = add(label, 'select', '');
      select.dataset.assign = String(record.id);
      select.setAttribute('aria-label', label.textContent + ' · ' + documentTitle(record));
      for (const [value, name] of Object.entries(names)) {
        const option = add(select, 'option', name);
        option.value = value;
        option.selected = record.owner === value;
      }
      select.addEventListener('change', () => {
        if (role !== 'admin' || published) return;
        record.owner = select.value;
        history.push(documentTitle(record) + ' · ' + word('Asignado a ', 'Assigned to ') + names[record.owner]);
        showHistory();
      });
    } else if (admin) {
      add(item, 'p', word('Titular: ', 'Owner: ') + names[record.owner]);
    } else {
      const button = add(item, 'button', word('Abrir PDF', 'Open PDF'));
      button.type = 'button';
      button.dataset.open = String(record.id);
      button.addEventListener('click', () => {
        selectRecord(record);
        reader.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      });
    }
  }
  showHistory();
}

function showHistory() {
  find('#documents-history-panel').hidden = role !== 'admin';
  const list = find('#documents-history');
  list.replaceChildren();
  find('#documents-empty-history').hidden = history.length > 0;
  if (role === 'admin') history.forEach(entry => add(list, 'li', entry));
}

roles.forEach(button => button.addEventListener('click', () => {
  role = button.dataset.documentRole;
  clearReader();
  show();
}));
confirm.addEventListener('click', () => {
  if (role !== 'admin' || published) return;
  published = true;
  history.push(word('Lote ficticio confirmado y publicado', 'Fictional batch confirmed and published'));
  show();
});
gesture.addEventListener('click', () => {
  hasMark = !hasMark;
  gesture.setAttribute('aria-pressed', String(hasMark));
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!selected || !owned(selected) || !selected.opened || selected.acknowledged) {
    status.textContent = word('Abre primero un documento de tu perfil.', 'Open a document from your own profile first.');
    return;
  }
  if (normalize(ownerName.value) !== normalize(names[role]) || !intent.checked || !hasMark) {
    status.textContent = word('Completa el nombre del perfil, la confirmación y el trazo de ejemplo.', 'Complete the profile name, confirmation and sample mark.');
    return;
  }
  selected.acknowledged = true;
  history.push(documentTitle(selected) + ' · ' + word('Acuse de ', 'Acknowledged by ') + names[role]);
  form.hidden = true;
  const deed = document.querySelector('.deed');
  deed.classList.remove('play'); void deed.getBoundingClientRect(); deed.classList.add('play');
  status.textContent = word('Acuse ficticio registrado.', 'Fictional acknowledgment recorded.');
  show();
});
find('#documents-reset').addEventListener('click', () => {
  fresh();
  status.textContent = word('Demo reiniciada.', 'Demo reset.');
});
fresh();
