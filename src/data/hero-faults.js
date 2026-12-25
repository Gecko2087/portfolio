// Fictional report faults. Each one is a mistake the real cases further down let you explore.
const t = (es, en) => ({ es, en });
export const faults = [
  { kind: 'swap', found: t('Dos cifras quedaron invertidas. Al informe le faltan 270.', 'Two digits got swapped. The report is 270 short.'), fixed: t('Corregido. 580,50 vuelve a ser 850,50.', 'Fixed. 580.50 is 850.50 again.'), passed: t('Salió con 270 de menos. Nadie recibió un aviso.', 'It went out 270 short. Nobody got a warning.') },
  { kind: 'missing', found: t('Falta el archivo de turnos. El informe parece completo, pero no lo está.', 'The shifts file is missing. The report looks complete, but it isn’t.'), fixed: t('Llegó el archivo. Ahora sí está completo.', 'The file arrived. Now it really is complete.'), passed: t('Salió incompleto y a simple vista no se nota.', 'It went out incomplete, and you can’t tell by looking.') },
  { kind: 'double', found: t('Una venta aparece dos veces. El total quedó inflado.', 'One sale appears twice. The total is inflated.'), fixed: t('Corregido. Cada venta se cuenta una sola vez.', 'Fixed. Each sale counts once.'), passed: t('Salió con una venta de más. Mañana alguien va a preguntar.', 'It went out with an extra sale. Someone will ask tomorrow.') },
];
