import { casePaths } from './cases.js';

(() => {
  const channels = new Set(['linkedin', 'cv', 'applications', 'direct']);
  const url = new URL(location.href);
  const source = url.searchParams.get('source');
  const fromLinkedIn = /^https:\/\/([a-z0-9-]+\.)?linkedin\.com(\/|$)/i.test(document.referrer);
  const channel = channels.has(source) ? source : fromLinkedIn ? 'linkedin' : 'direct';
  const send = (event, caseId) => {
    fetch('/_preview/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, channel, caseId }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => {});
  };

  function forwardSource() {
    const publicOrigin = 'https://lucas-nieto-portfolio.portfolio-lucas-nieto.workers.dev';
    for (const link of document.querySelectorAll('a[href]')) {
      const destination = new URL(link.href);
      const rawHref = link.getAttribute('href');
      if (rawHref.startsWith('#') || link.hasAttribute('download')) continue;
      if (destination.origin !== location.origin && destination.origin !== publicOrigin) continue;
      const local = new URL(destination.pathname + destination.search + destination.hash, location.origin);
      local.searchParams.set('source', /\/cv(?:-en)?\.html$/.test(url.pathname) ? 'cv' : channel);
      link.href = local.href;
    }
  }

  forwardSource();
  const path = url.pathname.replace(/\/$/, '');
  const isHome = path === '' || path === '/en';
  const isCv = /\/cv(?:-en)?\.html$/.test(path);
  const caseId = casePaths[path];
  const internalReferrer = document.referrer && new URL(document.referrer).origin === location.origin;
  if ((isHome || isCv || caseId) && !internalReferrer) send('visit');
  if (caseId) send('case_open', caseId);
  if (isCv) send('cv_open');
  if (isHome) {
    const notice = document.createElement('p');
    notice.textContent = document.documentElement.lang === 'en'
      ? 'Private preview. The contact form simulates acceptance.'
      : 'Vista previa privada. El formulario simula una aceptación.';
    document.querySelector('#contact-form')?.prepend(notice);
  }

  document.addEventListener('portfolio:contact-accepted', () => send('contact_accepted'));
})();
