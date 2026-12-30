'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { Plus, Search, Trash2, Pencil } from 'lucide-react';
import { useDados } from '@/hooks/useDados';
import { useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Botao, Campo, Entrada, AreaTexto, Selecao, Interruptor, Folha, Esqueleto, Vazio } from '@/components/ui';
import { Upload } from './Upload';

export type Linha = Record<string, unknown>;
export type TipoCampo = 'texto' | 'textarea' | 'numero' | 'dinheiro' | 'data' | 'hora' | 'bool' | 'select' | 'imagem' | 'audio' | 'arquivo' | 'lista' | 'cor';
export type CampoDef = { k: string; r: string; t?: TipoCampo; op?: { v: string | number; t: string }[]; fonte?: { tabela: string; valor: string; rotulo: string; ordem?: string; filtros?: Record<string, string | number | boolean> }; dica?: string; meio?: boolean; padrao?: unknown; pasta?: string; bucket?: string; linhas?: number; obrig?: boolean; placeholder?: string };
export type Acao = { t: string; icone?: ReactNode; cor?: 'prim' | 'sec' | 'perigo' | 'acento'; quando?: (i: Linha) => boolean; fn: (i: Linha) => Promise<void> | void };
export type Recurso = {
  chave: string; tabela: string; titulo: string; plural?: string; icone: string; secao: string; descricao?: string;
  campos: CampoDef[]; ordem?: string; desc?: boolean; limite?: number; pk?: string; select?: string;
  rotulo: (i: Linha) => string; sub?: (i: Linha) => string; badge?: (i: Linha) => string | undefined; buscar?: string[];
  acoes?: Acao[]; semCriar?: boolean; semEditar?: boolean; semApagar?: boolean; antesSalvar?: (v: Linha) => Linha | Promise<Linha>; href?: (i: Linha) => string;
  filtros?: { k: string; r: string; op: { v: string; t: string }[] }[];
  fixo?: Record<string, string>; // filtro fixo aplicado na consulta e preenchido ao criar (ex.: curso_id)
};

const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));
/** Mostra um item de campo 'lista' como texto editável (objetos de quiz/setlist viram uma linha legível). */
const listaTexto = (x: unknown): string => {
  if (typeof x !== 'object' || !x) return s(x);
  const o = x as Record<string, unknown>;
  if ('p' in o && Array.isArray(o.op)) return `${s(o.p)} | ${(o.op as string[]).map((op, i) => (i === Number(o.certa) ? '*' : '') + op).join(' | ')}`;
  if ('titulo' in o) return `${s(o.titulo)}${o.tom ? ' - ' + s(o.tom) : ''}`;
  return JSON.stringify(o);
};

export function Crud({ recurso: R, extra }: { recurso: Recurso; extra?: ReactNode }) {
  const { toast } = useToast(); const pk = R.pk || 'id';
  const [q, setQ] = useState(''); const [termo, setTermo] = useState('');
  const [filtro, setFiltro] = useState<Record<string, string>>({});
  const [pagina, setPagina] = useState(0);
  const [editando, setEditando] = useState<Linha | null>(null); const [criando, setCriando] = useState(false); const [ocupado, setOcupado] = useState(false);
  const tamanho = 40;
  useEffect(() => {
    const t = setTimeout(() => setTermo(q.trim().replace(/[,()."\\%_*]/g, ' ').trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  const identificador = JSON.stringify([R.chave, R.fixo || {}, termo, filtro, pagina]);
  const { dados, carregando, erro: erroLista, recarregar } = useDados<{ linhas: Linha[]; mais: boolean }>(`adm.lista.${identificador}`, async () => {
    let qb = supabase().from(R.tabela).select(R.select || '*');
    for (const [k, v] of Object.entries({ ...R.fixo, ...filtro })) if (v) qb = qb.eq(k, v);
    const campos = R.buscar || R.campos.filter((c) => !c.t || ['texto', 'textarea'].includes(c.t)).map((c) => c.k);
    if (termo && campos.length) qb = qb.or(campos.map((c) => `${c}.ilike.%${termo}%`).join(','));
    if (R.ordem) qb = qb.order(R.ordem, { ascending: !R.desc });
    if (R.ordem !== pk) qb = qb.order(pk);
    const inicio = pagina * tamanho;
    const { data, error } = await qb.range(inicio, inicio + tamanho);
    if (error) throw error;
    const linhas = (data || []) as unknown as Linha[];
    return { linhas: linhas.slice(0, tamanho), mais: linhas.length > tamanho };
  });
  const lista = dados?.linhas || [];

  const abrir = (i: Linha) => { setCriando(false); setEditando({ ...i }); };
  const novo = () => { setCriando(true); const v: Linha = { ...(R.fixo || {}) }; R.campos.forEach((c) => { v[c.k] = c.padrao !== undefined ? c.padrao : c.t === 'bool' ? false : c.t === 'lista' ? [] : c.t === 'numero' || c.t === 'dinheiro' ? 0 : ''; }); setEditando(v); };
  const salvar = async () => {
    if (!editando) return;
    for (const c of R.campos) if (c.obrig && !s(editando[c.k]).trim()) return toast(`Preencha "${c.r}".`, 'erro');
    setOcupado(true);
    try {
      let v: Linha = { ...(R.fixo || {}) }; R.campos.forEach((c) => { let x = editando[c.k]; if ((c.t === 'data' || c.t === 'hora') && x === '') x = null; if ((c.t === 'numero' || c.t === 'dinheiro') && (x === '' || x === null)) x = 0; v[c.k] = x; });
      if (!criando && editando[pk]) v[pk] = editando[pk];
      if (R.antesSalvar) v = await R.antesSalvar(v);
      const { error } = await supabase().from(R.tabela).upsert(v, { onConflict: pk }); if (error) throw error;
      toast('Salvo!'); setEditando(null); recarregar();
    } catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  const apagar = async (i: Linha) => {
    if (!confirm(`Excluir "${R.rotulo(i)}"?`)) return;
    const { error } = await supabase().from(R.tabela).delete().eq(pk, i[pk] as string);
    if (error) toast(mensagemErro(error), 'erro'); else { toast('Excluído.'); recarregar(); }
  };
  const rodar = async (a: Acao, i: Linha) => { try { await a.fn(i); recarregar(); } catch (e) { toast(mensagemErro(e), 'erro'); } };

  return (
    <div>
      <div className="flex gap-2 items-center">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 suave" /><Entrada value={q} onChange={(e) => { setQ(e.target.value); setPagina(0); }} placeholder="Buscar…" className="pl-10 py-2" /></div>
        {!R.semCriar && <Botao tamanho="sm" onClick={novo}><Plus size={16} />Novo</Botao>}
      </div>
      {R.filtros?.map((f) => <div key={f.k} className="rolo mt-3">{[{ v: '', t: 'Todos' }, ...f.op].map((o) => <button key={o.v} className={`chip ${(filtro[f.k] || '') === o.v ? 'chip-ativo' : 'chip-neutro'}`} onClick={() => { setFiltro({ ...filtro, [f.k]: o.v }); setPagina(0); }}>{o.t}</button>)}</div>)}
      {extra}
      <p className="suave text-xs mt-3 pl-1">{lista.length} {lista.length === 1 ? 'registro' : 'registros'}</p>
      {carregando ? <Esqueleto n={5} altura={60} className="mt-2" /> : erroLista ? <div className="cartao p-4 mt-2"><p>{erroLista}</p><button className="btn btn-sec btn-sm mt-2" onClick={recarregar}>Tentar novamente</button></div> : !lista.length ? <Vazio icone={R.icone} titulo="Nada por aqui" texto={R.semCriar ? undefined : 'Toque em Novo para cadastrar.'} /> : (
        <div className="cartao overflow-hidden divide-y divide-borda mt-2">{lista.map((i) => { const badge = R.badge?.(i); return (
          <div key={s(i[pk])} className="px-4 py-3">
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0" onClick={() => !R.semEditar && abrir(i)} role="button"><b className="font-semibold block truncate">{R.rotulo(i)}</b>{R.sub && <small className="suave text-xs block truncate">{R.sub(i)}</small>}</div>
              {badge && <span className="chip chip-neutro text-[11px]">{badge}</span>}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {R.href && <a className="btn btn-fantasma btn-xs" href={R.href(i)}>Abrir</a>}
              {!R.semEditar && <button className="btn btn-fantasma btn-xs" onClick={() => abrir(i)}><Pencil size={13} />Editar</button>}
              {R.acoes?.filter((a) => !a.quando || a.quando(i)).map((a) => <button key={a.t} className={`btn btn-xs ${a.cor === 'perigo' ? 'btn-perigo' : a.cor === 'acento' ? 'btn-acento' : a.cor === 'prim' ? 'btn-prim' : 'btn-sec'}`} onClick={() => rodar(a, i)}>{a.icone}{a.t}</button>)}
              {!R.semApagar && <button className="btn btn-fantasma btn-xs text-perigo ml-auto" onClick={() => apagar(i)}><Trash2 size={13} />Excluir</button>}
            </div>
          </div>); })}</div>
      )}
      {(pagina > 0 || dados?.mais) && <div className="flex items-center justify-between gap-2 mt-4">
        <button className="btn btn-sec btn-sm" disabled={pagina === 0 || carregando} onClick={() => setPagina((p) => p - 1)}>Anterior</button>
        <span className="suave text-sm">Página {pagina + 1}</span>
        <button className="btn btn-sec btn-sm" disabled={!dados?.mais || carregando} onClick={() => setPagina((p) => p + 1)}>Próxima</button>
      </div>}
      <Folha aberta={!!editando} aoFechar={() => setEditando(null)} titulo={criando ? `Novo ${R.titulo.toLowerCase()}` : `Editar ${R.titulo.toLowerCase()}`}>
        {editando && <Formulario campos={R.campos} valor={editando} aoMudar={setEditando} chave={s(editando[pk]) || 'novo'} />}
        <Botao bloco ocupado={ocupado} onClick={salvar} className="mt-2">Salvar</Botao>
      </Folha>
    </div>
  );
}

export function Formulario({ campos, valor, aoMudar, chave }: { campos: CampoDef[]; valor: Linha; aoMudar: (v: Linha) => void; chave: string }) {
  const [opcoesRelacionadas, setOpcoesRelacionadas] = useState<Record<string, { v: string; t: string }[]>>({});
  const set = (k: string, v: unknown) => aoMudar({ ...valor, [k]: v });
  useEffect(() => {
    let ativo = true;
    const fontes = campos.filter((c) => c.fonte);
    if (!fontes.length) { setOpcoesRelacionadas({}); return () => { ativo = false; }; }
    const carregar = async () => {
      const resultados = await Promise.all(fontes.map(async (c) => {
        const fonte = c.fonte!;
        let consulta = supabase().from(fonte.tabela).select(`${fonte.valor},${fonte.rotulo}`);
        for (const [campo, filtro] of Object.entries(fonte.filtros || {})) consulta = consulta.eq(campo, filtro);
        const { data, error } = await consulta.order(fonte.ordem || fonte.rotulo, { ascending: true }).limit(500);
        if (error) return [c.k, []] as const;
        const opcoes = (data || []).flatMap((linha: Record<string, unknown>) => {
          const v = linha[fonte.valor];
          return v === null || v === undefined ? [] : [{ v: String(v), t: String(linha[fonte.rotulo] ?? v) }];
        });
        return [c.k, opcoes] as const;
      }));
      if (ativo) setOpcoesRelacionadas(Object.fromEntries(resultados));
    };
    void carregar();
    return () => { ativo = false; };
  }, [campos]);
  return (
    <div className="grid grid-cols-2 gap-x-3">{campos.map((c) => {
      const v = valor[c.k]; const cls = c.meio ? '' : 'col-span-2';
      if (c.t === 'bool') return <div key={c.k} className={cls}><Interruptor rotulo={c.r} dica={c.dica} checked={!!v} onChange={(e) => set(c.k, e.target.checked)} /></div>;
      let campo: ReactNode;
      switch (c.t) {
        case 'textarea': campo = <AreaTexto rows={c.linhas || 4} value={s(v)} onChange={(e) => set(c.k, e.target.value)} placeholder={c.placeholder} />; break;
        case 'numero': campo = <Entrada type="number" inputMode="numeric" value={s(v)} onChange={(e) => set(c.k, e.target.value === '' ? '' : Number(e.target.value))} />; break;
        case 'dinheiro': campo = <Entrada type="number" step="0.01" inputMode="decimal" value={s(v)} onChange={(e) => set(c.k, e.target.value === '' ? '' : Number(e.target.value))} />; break;
        case 'data': campo = <Entrada type="date" value={s(v).slice(0, 10)} onChange={(e) => set(c.k, e.target.value)} />; break;
        case 'hora': campo = <Entrada type="time" value={s(v).slice(0, 5)} onChange={(e) => set(c.k, e.target.value)} />; break;
        case 'cor': campo = <Entrada type="color" value={s(v) || '#018f7f'} onChange={(e) => set(c.k, e.target.value)} />; break;
        case 'select': {
          const opcoes = [...(c.op || []), ...(opcoesRelacionadas[c.k] || [])];
          const temVazio = opcoes.some((o) => String(o.v) === '');
          campo = <Selecao value={s(v)} onChange={(e) => { const o = opcoes.find((x) => String(x.v) === e.target.value); set(c.k, o ? o.v : e.target.value); }}>
            {!temVazio && <option value="">{opcoes.length ? 'Selecione...' : 'Nenhum registro disponível'}</option>}
            {opcoes.map((o) => <option key={String(o.v)} value={String(o.v)}>{o.t}</option>)}
          </Selecao>;
          break;
        }
        case 'imagem': case 'audio': case 'arquivo': campo = <Upload tipo={c.t} valor={s(v)} bucket={c.bucket} pasta={`${c.pasta || 'geral'}/${chave}`} aoMudar={(url, ex) => { const n: Linha = { ...valor, [c.k]: url }; if (c.t === 'audio' && ex) { if (ex.duracao) n.duracao_seg = ex.duracao; n.arquivo = ex.caminho; } aoMudar(n); }} />; break;
        case 'lista': campo = <AreaTexto rows={c.linhas || 4} value={Array.isArray(v) ? (v as unknown[]).map(listaTexto).join('\\n') : s(v)} onChange={(e) => set(c.k, e.target.value.split('\\n'))} onBlur={(e) => set(c.k, e.target.value.split('\\n').map((x) => x.trim()).filter(Boolean))} placeholder="Uma por linha" />; break;
        default: campo = <Entrada value={s(v)} onChange={(e) => set(c.k, e.target.value)} placeholder={c.placeholder} />;
      }
      return <div key={c.k} className={cls}><Campo rotulo={c.r} dica={c.dica}>{campo}</Campo></div>;
    })}</div>
  );
}
