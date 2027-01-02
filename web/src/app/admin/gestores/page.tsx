'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, ShieldCheck, Save, UserRound, ChevronRight, AlertCircle } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { RECURSOS, SECOES_INFO } from '@/lib/admin-recursos';
import { Avatar, Cabecalho, Esqueleto, Vazio } from '@/components/ui';

type Secao = { id: string; chave: string; nome: string; descricao: string; tipo: string; ordem: number };
type Pessoa = { id: string; nome: string; email: string; foto_url: string; is_adm: boolean };
type Acesso = { secao_id: string; user_id: string };
const grupo = (chave: string) => chave === 'area:perguntas' ? 'conteudo' : chave === 'ebd' ? 'conteudo' : chave === 'push' ? 'push' : chave === 'area:radio-config' ? 'radio' : chave === 'area:acao-social' ? 'social' : chave === 'area:patrimonio' ? 'patrimonio' : chave === 'area:infantil' ? 'infantil' : chave === 'area:fiscal' ? 'fiscal' : chave === 'area:visitacao' ? 'visitacao' : RECURSOS.find((r) => 'area:' + r.chave === chave)?.secao || 'outros';

export default function GestaoAcessos() {
  const { ehPrincipal } = useAuth(); const { toast } = useToast();
  const [secoes, setSecoes] = useState<Secao[]>([]);
  const [acessos, setAcessos] = useState<Acesso[]>([]);
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [selecionada, setSelecionada] = useState<Pessoa | null>(null);
  const [chaves, setChaves] = useState<string[]>([]);
  const [consulta, setConsulta] = useState('');
  const [resultados, setResultados] = useState<Pessoa[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    const sb = supabase();
    const [s, a] = await Promise.all([
      sb.from('ibnm_secoes').select('id,chave,nome,descricao,tipo,ordem').eq('ativo', true).order('ordem'),
      sb.from('ibnm_secao_adms').select('secao_id,user_id'),
    ]);
    if (s.error || a.error) throw s.error || a.error;
    const ids = Array.from(new Set((a.data || []).map((x: Acesso) => x.user_id)));
    const p = ids.length ? await sb.from('ibnm_perfis').select('id,nome,email,foto_url,is_adm').in('id', ids) : { data: [], error: null };
    if (p.error) throw p.error;
    setSecoes((s.data || []) as Secao[]); setAcessos((a.data || []) as Acesso[]); setPessoas((p.data || []) as Pessoa[]);
  }, []);
  useEffect(() => {
    if (!ehPrincipal) return;
    let ativo = true;
    carregar().catch((e) => { if (ativo) setErro(mensagemErro(e)); }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [ehPrincipal, carregar]);
  useEffect(() => {
    let ativo = true;
    const termo = consulta.trim();
    if (termo.length < 2 || !ehPrincipal) return;
    const timer = setTimeout(() => {
      setBuscando(true);
      supabase().from('ibnm_perfis').select('id,nome,email,foto_url,is_adm').ilike('nome', `%${termo.replace(/[%_]/g, '')}%`).order('nome').limit(12)
        .then(({ data, error }) => {
          if (!ativo) return;
          setResultados(error ? [] : (data || []) as Pessoa[]);
          if (error) toast(mensagemErro(error), 'erro');
          setBuscando(false);
        });
    }, 300);
    return () => { ativo = false; clearTimeout(timer); };
  }, [consulta, ehPrincipal, toast]);
  const atuais = useMemo(() => selecionada ? acessos.filter((a) => a.user_id === selecionada.id).map((a) => secoes.find((s) => s.id === a.secao_id)?.chave).filter((x): x is string => !!x) : [], [selecionada, acessos, secoes]);
  const alterado = [...chaves].sort().join('|') !== [...atuais].sort().join('|');
  const escolher = (p: Pessoa) => {
    if (alterado && !confirm('Descartar alterações ainda não salvas?')) return;
    setSelecionada(p); setChaves(acessos.filter((a) => a.user_id === p.id).map((a) => secoes.find((s) => s.id === a.secao_id)?.chave).filter((x): x is string => !!x));
    setConsulta(''); setResultados([]); setBuscando(false);
  };
  const alternar = (chave: string) => setChaves((v) => v.includes(chave) ? v.filter((x) => x !== chave) : [...v, chave]);
  const salvar = async () => {
    if (!selecionada || !alterado) return;
    setSalvando(true);
    try {
      const { error } = await supabase().rpc('ibnm_salvar_acessos', { p_user_id: selecionada.id, p_chaves: chaves });
      if (error) throw error;
      await carregar(); toast('Acessos atualizados.');
    } catch (e) { toast(mensagemErro(e), 'erro'); }
    finally { setSalvando(false); }
  };
  const grupos = useMemo(() => {
    const itens = secoes.filter((s) => s.tipo === 'recurso' || s.chave === 'push' || s.chave === 'ebd');
    return Object.entries(SECOES_INFO).map(([id, info]) => ({ id, nome: info.nome, itens: itens.filter((s) => grupo(s.chave) === id) })).filter((g) => g.itens.length);
  }, [secoes]);
  const legadas = secoes.filter((s) => s.tipo !== 'recurso' && s.chave !== 'push' && s.chave !== 'ebd' && atuais.includes(s.chave));
  const termo = consulta.trim();
  if (!ehPrincipal) return <Vazio titulo="Acesso reservado ao administrador principal" />;
  if (carregando) return <Esqueleto n={4} />;
  if (erro || !secoes.some((s) => s.tipo === 'recurso')) return <Vazio titulo="Permissões ainda indisponíveis" texto={erro || 'Aplique a migração 06 no Supabase para habilitar a gestão por recurso.'} />;
  return <div className="admin-central">
    <Cabecalho titulo="Gestão de acessos" sub="Escolha uma pessoa e conceda apenas os recursos necessários." voltar={false} grande />
    <div className="cartao p-4">
      <label className="explorar-busca"><Search size={19} /><input value={consulta} onChange={(e) => { setConsulta(e.target.value); setBuscando(false); }} placeholder="Buscar pessoa pelo nome" aria-label="Buscar pessoa pelo nome" /></label>
      {termo.length >= 2 && <div className="divide-y divide-borda mt-2">
        {buscando ? <p className="suave text-sm p-2">Buscando…</p> : resultados.map((p) => <button key={p.id} className="acesso-pessoa" onClick={() => escolher(p)}><Avatar nome={p.nome} foto={p.foto_url || undefined} tamanho={36} /><span><b>{p.nome}</b><small>{p.email}</small></span><ChevronRight size={16} /></button>)}
      </div>}
    </div>
    {!!pessoas.length && <section><h2 className="titulo text-xl mb-2">Pessoas com acesso delegado</h2><div className="cartao divide-y divide-borda">
      {pessoas.map((p) => <button key={p.id} className="acesso-pessoa" onClick={() => escolher(p)}><Avatar nome={p.nome} foto={p.foto_url || undefined} tamanho={36} /><span><b>{p.nome}</b><small>{acessos.filter((a) => a.user_id === p.id).length} acesso(s)</small></span><ChevronRight size={16} /></button>)}
    </div></section>}
    {selecionada && <section className="cartao p-4">
      <div className="flex items-center gap-3 mb-4"><Avatar nome={selecionada.nome} foto={selecionada.foto_url || undefined} tamanho={48} /><div><h2 className="titulo text-xl">{selecionada.nome}</h2><p className="suave text-sm">{selecionada.email}</p></div></div>
      {selecionada.is_adm ? <p className="btn btn-suave"><ShieldCheck size={18} />Administrador com acesso geral</p> : <>
        {legadas.length > 0 && <div className="admin-legado"><p className="flex items-center gap-2 font-semibold"><AlertCircle size={17} />Acessos antigos por setor</p>
          <p className="text-sm mt-1">Esses acessos incluem vários recursos. Desmarque o setor para restringir aos recursos escolhidos abaixo.</p>
          {legadas.map((s) => <label key={s.chave} className="acesso-opcao"><input type="checkbox" checked={chaves.includes(s.chave)} onChange={() => alternar(s.chave)} />{s.nome}</label>)}
        </div>}
        {grupos.map((g) => <fieldset key={g.id} className="acesso-grupo"><legend>{g.nome}</legend>
          <div className="acesso-grade">{g.itens.map((s) => <label key={s.chave} className="acesso-opcao">
            <input type="checkbox" checked={chaves.includes(s.chave)} onChange={() => alternar(s.chave)} />
            <span><b>{s.nome}</b><small>{s.descricao}</small></span>
          </label>)}</div>
        </fieldset>)}
        <button className="btn btn-acento btn-bloco mt-5" disabled={!alterado || salvando} onClick={salvar}><Save size={18} />{salvando ? 'Salvando…' : 'Salvar acessos'}</button>
      </>}
    </section>}
    {!selecionada && <p className="suave text-sm flex items-center gap-2"><UserRound size={17} />Busque uma pessoa cadastrada para configurar seus acessos.</p>}
  </div>;
}
