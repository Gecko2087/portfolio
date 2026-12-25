// Synthetic data written for the case study. No row comes from a real operation.
export const period = '2026-11-16';

const files = (names, headers) => ({
  headers,
  names,
  texts: {
    calls: [headers.calls, 'C-101;2026-11-16;Alex;6.5', 'C-102;2026-11-16;Alex;4', 'C-103;2026-11-16;Sol;8.2', 'C-104;2026-11-16;Cris;5', 'C-105;2026-11-16;Sol;3.3', 'C-106;2026-11-16;Cris;7.5'].join('\n'),
    sales: [headers.sales, 'V-31;2026-11-16;Alex;1200', 'V-32;2026-11-16;Sol;850.50', 'V-33;2026-11-16;Sol;640'].join('\n'),
    shifts: [headers.shifts, '2026-11-16;Alex;6', '2026-11-16;Cris;4', '2026-11-16;Sol;6'].join('\n'),
  },
});

export const demo = {
  es: files(
    { calls: 'llamadas.csv', sales: 'ventas.csv', shifts: 'turnos.csv' },
    { calls: 'id;fecha;agente;minutos', sales: 'id;fecha;agente;importe', shifts: 'fecha;agente;horas' },
  ),
  en: files(
    { calls: 'calls.csv', sales: 'sales.csv', shifts: 'shifts.csv' },
    { calls: 'id;date;agent;minutes', sales: 'id;date;agent;amount', shifts: 'date;agent;hours' },
  ),
};

/** Each scenario edits the clean files, so the engine finds the problem by itself. */
export const scenarios = {
  clean: texts => texts,
  missing: texts => ({ ...texts, sales: '' }),
  duplicate: texts => ({ ...texts, calls: texts.calls + '\nC-103;2026-11-16;Sol;8.2\nC-104;2026-11-16;Cris;5' }),
  conflict: texts => ({ ...texts, sales: texts.sales + '\nV-32;2026-11-16;Sol;580.50' }),
  retry: texts => texts,
};
