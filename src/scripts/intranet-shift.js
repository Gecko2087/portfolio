const en = document.documentElement.lang === 'en';
const shift = document.querySelector('#shift');
const house = document.querySelector('.house');
const status = shift.querySelector('#shift-status');
const form = shift.querySelector('#coaching');
const commitment = form.querySelector('textarea');
const error = shift.querySelector('#coaching-error');
const reset = shift.querySelector('#shift-reset');
const tabs = [...shift.querySelectorAll('.who button')];
const badge = role => shift.querySelector(`button[data-role=${role}] [data-badge]`);

function openAs(role, focus = false) {
  shift.dataset.role = house.dataset.role = role;
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.role === role));
  for (const view of shift.querySelectorAll('[data-view]')) {
    view.hidden = view.dataset.view !== role;
    if (focus && !view.hidden) view.querySelector('h2').focus({ preventScroll: true });
  }
  badge(role).hidden = true;
}

function advance(stage, message, notify) {
  shift.dataset.stage = house.dataset.stage = stage;
  status.textContent = message;
  reset.hidden = stage === 'planned';
  for (const { dataset: { role } } of tabs) badge(role).hidden = role !== notify;
}

tabs.forEach(tab => tab.addEventListener('click', () => openAs(tab.dataset.role)));
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!commitment.value.trim()) {
    error.textContent = en ? 'Write the commitment before sending it.' : 'Escribe el compromiso antes de enviarlo.';
    commitment.focus();
    return;
  }
  error.textContent = '';
  shift.querySelector('[data-commitment]').textContent = commitment.value.trim();
  advance('sent', en ? 'Now open it as Alex.' : 'Ahora ábrelo como Alex.', 'agent');
  tabs[1].focus();
});
shift.querySelector('#acknowledge').addEventListener('click', () => {
  advance('acknowledged', en ? 'Now check what Noa can see.' : 'Ahora comprueba qué ve Noa.', 'manager');
  tabs[2].focus();
});
reset.addEventListener('click', () => {
  form.reset();
  advance('planned', '');
  openAs('supervisor', true);
});
house.dataset.role = 'supervisor';
house.dataset.stage = 'planned';
// The rooms are also doors.
for (const room of house.querySelectorAll('[data-room]')) room.addEventListener('click', () => openAs(room.dataset.room));
