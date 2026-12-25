/* PIX — código "copia e cola" (BR Code / EMV) gerado no aparelho */
const tlv = (id: string, valor: string) => id + String(valor.length).padStart(2, '0') + valor;

export function crc16(texto: string) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

const semAcento = (t: string) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const normaliza = (t: string) => semAcento(t).toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

export function limparChave(chave: string, tipo: string) {
  const c = String(chave || '').trim();
  if (!c) return '';
  const t = semAcento(tipo).toLowerCase();
  if (/telefone|celular|whats/.test(t)) {
    let d = c.replace(/\D/g, '');
    if (d.length <= 11) d = '55' + d;
    return '+' + d;
  }
  if (/cpf|cnpj/.test(t)) return c.replace(/\D/g, '');
  if (/e-?mail/.test(t)) return c.toLowerCase();
  return c;
}

export function montarPayload(cfg: { chave: string; tipo: string; nome: string; cidade: string; valor?: number | string; descricao?: string; txid?: string }) {
  const chave = limparChave(cfg.chave, cfg.tipo);
  if (!chave) return '';
  const nome = (normaliza(cfg.nome) || 'IGREJA').slice(0, 25);
  const cidade = (normaliza(cfg.cidade) || 'BRASIL').slice(0, 15);
  let mai = tlv('00', 'br.gov.bcb.pix') + tlv('01', chave);
  if (cfg.descricao) mai += tlv('02', normaliza(cfg.descricao).slice(0, 40));
  let p = tlv('00', '01') + tlv('26', mai) + tlv('52', '0000') + tlv('53', '986');
  const valor = Number(String(cfg.valor ?? '').replace(',', '.'));
  if (valor > 0) p += tlv('54', valor.toFixed(2));
  p += tlv('58', 'BR') + tlv('59', nome) + tlv('60', cidade);
  const txid = String(cfg.txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  p += tlv('62', tlv('05', txid)) + '6304';
  return p + crc16(p);
}
