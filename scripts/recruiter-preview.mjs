import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { casePaths } from './recruiter-preview-cases.js';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const directory = resolve(root) + sep;
const client = await readFile(new URL('./recruiter-preview-client.js', import.meta.url));
const caseModule = await readFile(new URL('./recruiter-preview-cases.js', import.meta.url));
const cases = new Set(Object.values(casePaths));
const channels = ['linkedin', 'cv', 'applications', 'direct'];
const events = ['visit', 'case_open', 'cv_open', 'contact_accepted'];
const totals = new Map();
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml',
  '.pdf': 'application/pdf',
};

async function json(request, maxBytes) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) throw new Error('Payload too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

createServer(async (request, response) => {
  const port = response.socket.localPort;
  const origin = 'http://127.0.0.1:' + port;
  const send = (status, type, content) => {
    response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    response.end(content);
  };
  const sendJson = (status, value) => send(status, types['.json'], JSON.stringify(value));
  if (request.headers.host !== '127.0.0.1:' + port) return sendJson(403, { ok: false });
  try {
    const url = new URL(request.url, origin);
    if (request.method === 'POST') {
      if (request.headers.origin !== origin) return sendJson(403, { ok: false });
      if (url.pathname === '/_preview/events') {
        const data = await json(request, 256);
        const byCase = data.event === 'case_open';
        if (Object.keys(data).length !== (byCase ? 3 : 2)
            || !events.includes(data.event) || !channels.includes(data.channel)
            || (byCase && !cases.has(data.caseId))) {
          return sendJson(400, { ok: false });
        }
        const key = [data.channel, data.event, ...(byCase ? [data.caseId] : [])].join('/');
        totals.set(key, (totals.get(key) ?? 0) + 1);
        return send(204, 'text/plain', '');
      }
      if (url.pathname === '/api/contact') {
        const { requestId } = await json(request, 16384);
        return typeof requestId === 'string' && /^[a-f0-9-]{36}$/i.test(requestId)
          ? sendJson(200, { ok: true, code: 'accepted', requestId })
          : sendJson(400, { ok: false });
      }
      return sendJson(404, { ok: false });
    }
    if (request.method !== 'GET') return sendJson(405, { ok: false });
    if (url.pathname === '/_preview/events') return sendJson(200, Object.fromEntries(totals));
    if (url.pathname === '/_preview/client.js') return send(200, types['.js'], client);
    if (url.pathname === '/_preview/cases.js') return send(200, types['.js'], caseModule);
    if (url.pathname === '/contact-config.js') {
      return send(200, types['.js'], 'window.portfolioContact=' + JSON.stringify({ endpoint: origin + '/api/contact', apiOrigin: origin }));
    }
    const pathname = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname).replace(/\/$/, '');
    const file = resolve(directory, '.' + pathname + (extname(pathname) ? '' : '.html'));
    if (!file.startsWith(directory)) return sendJson(404, { ok: false });
    const extension = extname(file);
    const bytes = await readFile(file);
    const body = extension === '.html'
      ? bytes.toString('utf8').replace('</head>', '<script type="module" src="/_preview/client.js"></script></head>')
      : bytes;
    return send(200, types[extension] ?? 'application/octet-stream', body);
  } catch (error) {
    return sendJson(error.code === 'ENOENT' ? 404 : 400, { ok: false });
  }
}).listen(Number(process.env.PORT) || 4381, '127.0.0.1', function () {
  console.log('Private preview: http://127.0.0.1:' + this.address().port + '/');
});
