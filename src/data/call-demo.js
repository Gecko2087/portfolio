// Fictional call. "cites" is the line the suggested score relies on.
const agent = { es: 'Sol, agente', en: 'Sol, agent' };
const caller = { es: 'Cliente', en: 'Caller' };
const line = (time, who, es, en) => ({ time, who: who === agent ? 'agent' : 'caller', name: who, text: { es, en } });

export const lines = [
  line('00:04', agent, 'Buenos días, gracias por llamar. Soy Sol, ¿en qué puedo ayudarte?', 'Good morning, thanks for calling. This is Sol. How can I help?'),
  line('00:09', caller, 'Hola. Desde ayer no me anda internet y trabajo desde casa.', 'Hi. My internet has been down since yesterday and I work from home.'),
  line('00:16', agent, 'Entiendo que lo necesitas para trabajar. ¿Falla en todos los equipos o solo en uno?', 'I understand you need it for work. Is it down on every device or just one?'),
  line('00:23', caller, 'En todos. La luz del módem está en rojo.', 'Every one. The light on the modem is red.'),
  line('00:29', agent, 'Con esa luz en rojo, el problema es de la línea. Voy a pedir la visita de un técnico.', 'A red light means the problem is on the line. I’ll request a technician visit.'),
  line('00:41', caller, '¿Cuándo vendría?', 'When would they come?'),
  line('00:44', agent, 'Mañana, entre las 9 y las 13. Te avisamos al número terminado en 40.', 'Tomorrow, between 9 and 1. We’ll text you on the number ending in 40.'),
  line('00:52', caller, 'Ese número ya no lo uso.', 'I don’t use that number anymore.'),
  line('00:55', agent, 'Perfecto, queda registrado. ¿Te ayudo con algo más?', 'Perfect, that’s all set. Can I help with anything else?'),
  line('01:01', caller, 'No, nada más. Gracias.', 'No, that’s all. Thanks.'),
  line('01:03', agent, 'Gracias a ti. Que tengas buen día.', 'Thank you. Have a good day.'),
];
export const criteria = [
  { cites: 0, name: { es: 'Apertura', en: 'Opening' }, rule: { es: 'Saluda, se presenta y ofrece ayuda.', en: 'Greets the caller, gives a name and offers help.' } },
  { cites: 2, name: { es: 'Diagnóstico', en: 'Diagnosis' }, rule: { es: 'Pregunta para ubicar el problema.', en: 'Asks a question that narrows down the problem.' } },
  { cites: 6, name: { es: 'Próximo paso', en: 'Next step' }, rule: { es: 'Da una fecha y confirma cómo va a avisar.', en: 'Gives a date and confirms how the caller will be told.' } },
  { cites: 8, name: { es: 'Cierre', en: 'Closing' }, rule: { es: 'Ofrece más ayuda antes de despedirse.', en: 'Offers more help before saying goodbye.' } },
];
export const flawed = { criterion: 2, line: 7 };
export const levels = { es: ['No cumple', 'Parcial', 'Cumple'], en: ['Not met', 'Partial', 'Met'] };
