// Horas sempre no horário de Brasília, mesmo que o celular esteja em outro fuso.
const FUSO = 'America/Sao_Paulo';
const fmtHora = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' });
const fmtHoraSeg = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const fmtDia = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' });
const fmtPartes = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO, weekday: 'short', month: '2-digit', day: '2-digit', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
});

// O mesmo horário dos robôs (remoto.js): segunda a sábado, 08:00 às 19:00; descansam em 25/12 e 01/01.
const DIAS_ROBO = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FERIADOS_ROBO = ['12-25', '01-01'];

export function paraData(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function hora(valor) {
  const d = paraData(valor);
  return d ? fmtHora.format(d) : '—';
}

export function horaSeg(valor) {
  const d = paraData(valor);
  return d ? fmtHoraSeg.format(d) : '—';
}

/** "hoje 11:02", "ontem 18:40" ou "20/12 18:40". */
export function quando(valor) {
  const d = paraData(valor);
  if (!d) return '';
  const dia = fmtDia.format(d);
  if (dia === fmtDia.format(new Date())) return `hoje ${fmtHora.format(d)}`;
  if (dia === fmtDia.format(new Date(Date.now() - 86400000))) return `ontem ${fmtHora.format(d)}`;
  return `${dia} ${fmtHora.format(d)}`;
}

/** "agora", "há 3 min", "há 1 h 20 min", "há 2 dias". */
export function haQuanto(segundos) {
  if (segundos === null || segundos === undefined) return '';
  const s = Math.max(0, Math.round(segundos));
  if (s < 45) return 'agora';
  const min = Math.round(s / 60);
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return min % 60 ? `há ${h} h ${min % 60} min` : `há ${h} h`;
  const dias = Math.floor(h / 24);
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
}

function partes(d) {
  const p = Object.fromEntries(fmtPartes.formatToParts(d).map((x) => [x.type, x.value]));
  return { semana: p.weekday, mesDia: `${p.month}-${p.day}`, hora: Number(p.hour), minuto: Number(p.minute) };
}

/** Agora é horário de robô? (segunda a sábado, 08:00 às 19:00, fora 25/12 e 01/01) */
export function horarioDeRobo(d = new Date()) {
  const p = partes(d);
  if (!DIAS_ROBO.includes(p.semana) || FERIADOS_ROBO.includes(p.mesDia)) return false;
  return p.hora >= 8 && p.hora < 19;
}
