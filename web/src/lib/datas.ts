/* Datas em português, sem bibliotecas */
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export const pad = (n: number) => String(n).padStart(2, '0');

export function hojeISO(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function deISO(iso?: string | null): Date | null {
  if (!iso) return null;
  const valor = String(iso).slice(0, 10);
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(valor)) return null;
  const [a, m, dia] = valor.split('-').map(Number);
  if (!a || m < 1 || m > 12 || dia < 1 || dia > 31) return null;
  const data = new Date(a, m - 1, dia);
  if (data.getFullYear() !== a || data.getMonth() !== m - 1 || data.getDate() !== dia) {
    return null;
  }
  return data;
}

export function dataLonga(iso?: string | null) {
  const d = deISO(iso); if (!d) return '';
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export function dataCurta(iso?: string | null) {
  const d = deISO(iso); if (!d) return '';
  return `${d.getDate()} ${MESES_CURTOS[d.getMonth()]}`;
}

export function horaCurta(h?: string | null) {
  if (!h) return '';
  const [hh, mm] = String(h).split(':');
  return mm && mm !== '00' ? `${Number(hh)}h${mm}` : `${Number(hh)}h`;
}

export function saudacao(nome?: string) {
  const h = new Date().getHours();
  const s = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  return nome ? `${s}, ${nome.split(' ')[0]}` : s;
}

export function tempoRelativo(iso: string) {
  const d = new Date(iso); if (isNaN(+d)) return '';
  const s = Math.round((Date.now() - +d) / 1000);
  if (s < 60) return 'agora';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `há ${Math.floor(s / 86400)} d`;
  return dataCurta(iso.slice(0, 10));
}

export function dinheiro(v: number | string | null | undefined) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Próxima ocorrência de um evento (recorrente ou com data). */
export function proximaOcorrencia(ev: { data?: string | null; recorrente?: boolean; dia_semana?: number | null; hora?: string | null }, agora = new Date()): Date | null {
  if (ev.recorrente && ev.dia_semana !== null && ev.dia_semana !== undefined) {
    const d = new Date(agora); d.setSeconds(0, 0);
    const [hh, mm] = String(ev.hora || '00:00').split(':').map(Number);
    d.setHours(hh || 0, mm || 0, 0, 0);
    const diff = (Number(ev.dia_semana) - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + diff);
    if (diff === 0 && d < agora) d.setDate(d.getDate() + 7);
    return d;
  }
  const d = deISO(ev.data); if (!d) return null;
  const [hh, mm] = String(ev.hora || '00:00').split(':').map(Number);
  d.setHours(hh || 0, mm || 0, 0, 0);
  return d;
}

export function contagem(ate: Date, agora = new Date()) {
  const s = Math.max(0, Math.floor((+ate - +agora) / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), seg = s % 60;
  return { d, h, m, s: seg, total: s };
}
