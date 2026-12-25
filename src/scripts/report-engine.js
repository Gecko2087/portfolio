// Small reporting pipeline for the public case study. Pure and deterministic:
// it reads three CSV texts, returns stable codes and never touches the page.
export const LIMITS = Object.freeze({ bytes: 20_000, rows: 200 });

const KINDS = {
  calls: ['id', 'date', 'agent', 'number'],
  sales: ['id', 'date', 'agent', 'number'],
  shifts: ['date', 'agent', 'number'],
};

/** Accepts 12.5 or 12,5. Rejects empty, negative and non-numeric values. */
export function parseNumber(text) {
  return /^\d{1,7}([.,]\d{1,2})?$/.test(text) ? Number(text.replace(',', '.')) : null;
}

/** Parse one source. Every data row ends as used, duplicate or rejected. */
export function readSource(kind, text, header, period) {
  const columns = KINDS[kind];
  const result = { kind, read: 0, rows: [], duplicates: [], issues: [] };
  if (!text.trim()) return { ...result, missing: true };
  if (new TextEncoder().encode(text).byteLength > LIMITS.bytes) return { ...result, blocked: 'TOO_LARGE' };

  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((line, index) => ({ line: index + 1, raw: line.trim() }))
    .filter(entry => entry.raw);
  if (lines[0].raw !== header) return { ...result, blocked: 'BAD_HEADER' };
  if (lines.length === 1) return { ...result, missing: true };
  if (lines.length - 1 > LIMITS.rows) return { ...result, blocked: 'TOO_LARGE' };

  const seen = new Map();
  for (const { line, raw } of lines.slice(1)) {
    result.read += 1;
    const cells = raw.split(';').map(cell => cell.trim());
    const reject = code => result.issues.push({ kind, line, code, raw });
    if (cells.length !== columns.length) { reject('COLUMNS'); continue; }
    const row = Object.fromEntries(columns.map((name, index) => [name, cells[index]]));
    if (!row.agent || (columns.includes('id') && !row.id)) { reject('EMPTY'); continue; }
    if (row.date !== period) { reject('PERIOD'); continue; }
    row.number = parseNumber(row.number);
    if (row.number === null) { reject('NUMBER'); continue; }

    const key = row.id ?? row.agent;
    const content = JSON.stringify(row);
    if (seen.has(key)) {
      // The same record twice is noise. The same id with other data needs a person.
      if (seen.get(key) === content) result.duplicates.push({ kind, line });
      else reject('CONFLICT');
      continue;
    }
    seen.set(key, content);
    result.rows.push({ ...row, line });
  }
  return result;
}

/** Build the report for one period. `blockers` non-empty means nobody receives it. */
export function buildReport({ period, texts, headers }) {
  const sources = Object.keys(KINDS).map(kind => readSource(kind, texts[kind] ?? '', headers[kind], period));
  const [calls, sales, shifts] = sources;
  const blockers = [];
  for (const source of sources) {
    if (source.missing) blockers.push({ code: 'MISSING', kind: source.kind });
    else if (source.blocked) blockers.push({ code: source.blocked, kind: source.kind });
    blockers.push(...source.issues);
  }

  const agents = new Map(shifts.rows.map(row => [row.agent, { agent: row.agent, hours: row.number, calls: 0, minutes: 0, sales: 0, amount: 0 }]));
  for (const [source, count, total] of [[calls, 'calls', 'minutes'], [sales, 'sales', 'amount']]) {
    for (const row of source.rows) {
      const agent = agents.get(row.agent);
      if (agent) { agent[count] += 1; agent[total] = Math.round((agent[total] + row.number) * 100) / 100; }
      else if (!shifts.missing && !shifts.blocked) blockers.push({ code: 'NO_SHIFT', kind: source.kind, line: row.line, raw: row.agent });
    }
  }

  const count = pick => sources.reduce((sum, source) => sum + pick(source), 0);
  const totals = {
    read: count(source => source.read),
    used: count(source => source.rows.length),
    duplicates: count(source => source.duplicates.length),
    rejected: count(source => source.issues.length),
  };
  const table = [...agents.values()].sort((a, b) => a.agent.localeCompare(b.agent));
  return {
    period, sources, blockers, totals, table,
    duplicates: sources.flatMap(source => source.duplicates),
    balanced: totals.read === totals.used + totals.duplicates + totals.rejected,
    fingerprint: JSON.stringify([period, table]),
  };
}

/**
 * Decide what to do with a report. The ledger maps period -> {fingerprint, version}
 * and only changes after a confirmed delivery, so retrying is always safe.
 */
export function deliver(report, ledger, send = () => true) {
  if (report.blockers.length || !report.balanced) return { status: 'held' };
  const previous = ledger.get(report.period);
  if (previous?.fingerprint === report.fingerprint) return { status: 'unchanged', version: previous.version };
  if (!send()) return { status: 'failed' };
  const version = (previous?.version ?? 0) + 1;
  ledger.set(report.period, { fingerprint: report.fingerprint, version });
  return { status: previous ? 'corrected' : 'delivered', version };
}

/** CSV for the visitor. Quotes cells and neutralizes spreadsheet formulas. */
export function toCsv(header, rows) {
  const cell = value => {
    const text = String(value);
    const safe = typeof value === 'string' && /^[=+\-@\t]/.test(text) ? "'" + text : text;
    return /[";\n]/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe;
  };
  return [header, ...rows].map(row => row.map(cell).join(';')).join('\r\n') + '\r\n';
}
