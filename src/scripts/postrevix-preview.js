const en = document.documentElement.lang === 'en';
const scenario = document.querySelector('#mail-scenario');
const run = document.querySelector('#mail-run');
const copy = document.querySelector('#mail-copy');
const hash = document.querySelector('#mail-hash');
const result = document.querySelector('#mail-result');
const original = 'Synthetic message\nSynthetic attachment';
const copies = {
  complete: original,
  interrupted: 'Synthetic message',
  modified: 'Synthetic message\nModified synthetic attachment',
};
const copyLabels = en
  ? { complete: 'Complete sample', interrupted: 'Partial copy retained in isolation', modified: 'Modified copy retained in isolation' }
  : { complete: 'Muestra completa', interrupted: 'Copia parcial conservada en aislamiento', modified: 'Copia modificada conservada en aislamiento' };
const shards = document.querySelector('.shards');
let revision = 0;

async function digest(value) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

scenario.addEventListener('change', () => {
  revision += 1;
  copy.textContent = hash.textContent = '—';
  shards.classList.remove('play');
  shards.dataset.state = scenario.value;
  result.textContent = en ? 'Ready to verify.' : 'Listo para verificar.';
});
run.addEventListener('click', async () => {
  const current = ++revision;
  const chosen = scenario.value;
  try {
    const [expected, actual] = await Promise.all([digest(original), digest(copies[chosen])]);
    if (current !== revision) return;
    copy.textContent = copyLabels[chosen];
    hash.textContent = (en ? 'Source: ' : 'Origen: ') + expected + '\n' + (en ? 'Copy: ' : 'Copia: ') + actual;
    result.textContent = expected === actual
      ? (en ? 'Verified. Fingerprints match. The fictional copy can proceed.' : 'Verificada. Las huellas coinciden. La copia ficticia puede avanzar.')
      : (en ? 'Blocked. Fingerprints differ. The copy remains isolated and the original is unchanged.' : 'Bloqueada. Las huellas difieren. La copia queda aislada y el original se conserva.');
  } catch {
    if (current === revision) result.textContent = en ? 'SHA-256 is unavailable in this browser context.' : 'SHA-256 no está disponible en este contexto del navegador.';
  }
});
