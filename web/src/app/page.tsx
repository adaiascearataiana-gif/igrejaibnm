'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, CalendarDays, Share2, Bookmark, Play, MapPin, ChevronRight, Users, Cake } from 'lucide-react';
import { useAuth, useConfig, useToast } from '@/hooks/useApp';
import { useDados, useRelogio } from '@/hooks/useDados';
import { useRadio } from '@/hooks/useRadio';
import { supabase } from '@/lib/supabase';
import { versiculoDoDia, Favoritos, type VersiculoDia } from '@/lib/biblia';
import { contagem, dataLonga, dinheiro, hojeISO, horaCurta, proximaOcorrencia, DIAS, tempoRelativo } from '@/lib/datas';
import type { Aniversariante, Aviso, Campanha, Devocional, Evento, Grupo, Sermao, Album } from '@/lib/tipos';
import { Esqueleto, Progresso, Secao, Avatar } from '@/components/ui';
import { CartaoSermao } from '@/components/midia/CartaoSermao';
import { AtalhosInicio } from '@/components/inicio/Atalhos';
import { ArrowUpRight, CalendarCheck, Sparkles } from 'lucide-react';
import { CartaoComoEstou } from '@/components/Cuidado';
import { CartaoJornada } from '@/components/Jornada';

type Inicio = { devocional: Devocional | null; eventos: Evento[]; avisos: Aviso[]; sermoes: Sermao[]; grupos: Grupo[]; campanhas: Campanha[]; albuns: Album[]; aniversariantes: Aniversariante[] };

type InicioPrincipal = Pick<Inicio, 'devocional' | 'eventos' | 'avisos' | 'sermoes'>;
type InicioExtra = Pick<Inicio, 'grupos' | 'campanhas' | 'albuns' | 'aniversariantes'>;

async function carregarInicio(): Promise<InicioPrincipal> {
  const sb = supabase(); const hoje = hojeISO();
  const [dev, ev, av, se] = await Promise.all([
    sb.from('ibnm_devocionais').select('*').eq('publicado', true).lte('data', hoje).order('data', { ascending: false }).limit(1),
    sb.from('ibnm_eventos').select('*').eq('publicado', true).or(`recorrente.eq.true,data.gte.${hoje}`).order('data', { ascending: true, nullsFirst: false }).limit(40),
    sb.from('ibnm_avisos').select('*').eq('publicado', true).or(`expira_em.is.null,expira_em.gte.${hoje}`).order('fixado', { ascending: false }).order('criado_em', { ascending: false }).limit(5),
    sb.from('ibnm_sermoes').select('*').eq('publicado', true).order('data', { ascending: false }).limit(6),
  ]);
  const erro = [dev, ev, av, se].find((r) => r.error)?.error;
  if (erro) throw erro;
  return { devocional: dev.data?.[0] || null, eventos: ev.data || [], avisos: av.data || [], sermoes: se.data || [] };
}

async function carregarComplementos(logado: boolean): Promise<InicioExtra> {
  const sb = supabase();
  const [gr, ca, al, an] = await Promise.all([
    sb.from('ibnm_grupos').select('*').eq('ativo', true).order('ordem').limit(12),
    sb.from('ibnm_campanhas').select('*').eq('ativa', true).order('criado_em', { ascending: false }).limit(2),
    sb.from('ibnm_albuns').select('*').eq('publicado', true).order('data', { ascending: false }).limit(4),
    logado ? sb.rpc('ibnm_aniversariantes') : Promise.resolve({ data: [], error: null }),
  ]);
  const erro = [gr, ca, al, an].find((r) => r.error)?.error;
  if (erro) throw erro;
  return { grupos: gr.data || [], campanhas: ca.data || [], albuns: al.data || [], aniversariantes: (an.data as Aniversariante[]) || [] };
}

export default function PaginaInicio() {
  const { logado, perfil, pronto } = useAuth();
  const cfg = useConfig();
  const { dados: principal, carregando } = useDados<InicioPrincipal>(pronto ? 'inicio.principal' : null, carregarInicio);
  const { dados: extras } = useDados<InicioExtra>(pronto ? `inicio.extras.${logado ? 'm' : 'v'}` : null, () => carregarComplementos(logado), [logado]);
  const dados: Inicio | null = principal ? { ...principal, ...(extras || { grupos: [], campanhas: [], albuns: [], aniversariantes: [] }) } : null;
  const aoVivo = cfg.aovivo?.ativo || (cfg.radio?.ativa && cfg.radio?.ao_vivo);

  return (
    <div className="inicio-pagina anim-entrar">
      <div className="inicio-boas-vindas">
        <div><p className="rotulo">Igreja Batista em Nova Metrópole</p>
          <h1 className="display">{perfil ? `Olá, ${perfil.nome.split(' ')[0]}` : 'Bem-vindo à IBNM'}</h1>
          <p className="suave">Palavra, encontros e comunidade para a sua semana.</p>
        </div>
        <Link href="/semana" className="inicio-semana-link" aria-label="Minha semana"><CalendarCheck size={19} /><span>Minha semana</span><ArrowUpRight size={16} /></Link>
      </div>
      <HeroVersiculo />
      {aoVivo && <CartaoAoVivo />}
      <AtalhosInicio />
      {!pronto || (carregando && !dados) ? <Esqueleto n={4} altura={110} className="mt-4" /> : dados && (
        <>
          <div className="inicio-destaques">
            <ProximoCulto eventos={dados.eventos} />
            {dados.devocional && <CartaoDevocional d={dados.devocional} />}
          </div>
          {aoVivo && <span className="sr-only">Transmissão disponível</span>}
          {dados.avisos.length > 0 && <Avisos avisos={dados.avisos} />}
          {dados.sermoes.length > 0 && <Sermoes sermoes={dados.sermoes} />}
          <Link href="/comunidade" className="inicio-comunidade">
            <span className="inicio-comunidade-icone"><Users size={25} /></span>
            <span className="flex-1"><b className="titulo text-xl block">Vida em comunidade</b><small className="suave">Grupos, oração, cuidado e oportunidades de servir</small></span>
            <ChevronRight size={20} />
          </Link>
          {dados.grupos.length > 0 && <Stories grupos={dados.grupos} albuns={dados.albuns} />}
          {logado && <CartaoJornada />}
          {logado && <CartaoComoEstou />}
          {dados.campanhas.map((c) => <CartaoCampanha key={c.id} c={c} />)}
          {logado && dados.aniversariantes.length > 0 && <Aniversariantes lista={dados.aniversariantes} />}
          {!logado && <ConviteEntrar />}
        </>
      )}
    </div>
  );
}

/* ---------- versículo do dia ---------- */
function HeroVersiculo() {
  const { toast } = useToast();
  const [v, setV] = useState<VersiculoDia | null>(null);
  const [fav, setFav] = useState(false);
  useEffect(() => { versiculoDoDia().then((x) => { setV(x); setFav(Favoritos.ler().includes(`${x.ab} ${x.cap} ${x.v}`)); }).catch(() => {}); }, []);
  const compartilhar = async () => {
    if (!v) return;
    const texto = `“${v.texto}”\n— ${v.ref}\n\nVersículo do dia · App IBNM`;
    if (navigator.share) { try { await navigator.share({ text: texto }); } catch { /* cancelou */ } }
    else { await navigator.clipboard.writeText(texto); toast('Versículo copiado!'); }
  };
  const favoritar = () => {
    if (!v) return;
    const k = `${v.ab} ${v.cap} ${v.v}`; const lista = Favoritos.ler();
    const novo = lista.includes(k) ? lista.filter((x) => x !== k) : [...lista, k];
    Favoritos.gravar(novo); setFav(!lista.includes(k)); toast(lista.includes(k) ? 'Removido dos favoritos' : 'Guardado nos favoritos ✨');
  };
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="versiculo-destaque">
      <div className="versiculo-arte" aria-hidden="true" />
      <div className="versiculo-conteudo">
        <p className="versiculo-rotulo"><Sparkles size={15} /> Palavra para hoje</p>
        {v ? <Link href={`/biblia/${v.ab}/${v.cap}?v=${v.v}`} className="versiculo-link">
          <h2 className="display">“{v.texto}”</h2>
          <span className="versiculo-ref">{v.ref} <span>· ARA</span></span>
        </Link> : <div className="esqueleto h-24 mt-3 opacity-30" />}
        <div className="versiculo-acoes">
          <button onClick={favoritar} disabled={!v} aria-pressed={fav} className="versiculo-botao"><Bookmark size={17} fill={fav ? 'currentColor' : 'none'} />{fav ? 'Salvo' : 'Salvar'}</button>
          <button onClick={compartilhar} disabled={!v} className="versiculo-botao"><Share2 size={17} />Compartilhar</button>
        </div>
      </div>
    </motion.section>
  );
}

function CartaoAoVivo() {
  const cfg = useConfig();
  const radio = useRadio();
  const video = cfg.aovivo?.ativo && cfg.aovivo?.youtube;
  return (
    <Link href={video ? '/aovivo' : '/radio'} className="cartao mt-4 flex items-center gap-3 p-3 pr-4">
      <div className="w-14 h-14 rounded-2xl grad flex items-center justify-center flex-none"><Play size={24} fill="currentColor" /></div>
      <div className="flex-1 min-w-0">
        <span className="chip chip-vivo">AO VIVO</span>
        <b className="block font-semibold mt-1 truncate">{video ? cfg.aovivo?.titulo || 'Culto ao vivo' : cfg.radio.nome || 'Rádio IBNM ao vivo'}</b>
        <small className="suave text-xs">{video ? 'Assista pelo app' : radio.ouvintes ? `${radio.ouvintes} ouvindo agora` : 'Ouça pelo app'}</small>
      </div>
      <ChevronRight className="text-fraco" />
    </Link>
  );
}

function Stories({ grupos, albuns }: { grupos: Grupo[]; albuns: Album[] }) {
  return (
    <div className="rolo mt-2">
      {albuns.slice(0, 2).map((a) => (
        <Link key={a.id} href={`/galeria/${a.id}`} className="story">
          <div className="story-anel"><div>{a.capa ? <img src={a.capa} alt="" /> : '📸'}</div></div><span>{a.titulo}</span>
        </Link>
      ))}
      {grupos.map((g) => (
        <Link key={g.id} href={`/grupos/${g.id}`} className="story">
          <div className="story-anel"><div>{g.imagem ? <img src={g.imagem} alt="" /> : g.icone || '👥'}</div></div><span>{g.nome}</span>
        </Link>
      ))}
    </div>
  );
}

function ProximoCulto({ eventos }: { eventos: Evento[] }) {
  const agora = useRelogio(1000); const minuto = Math.floor(+agora / 60000);
  const prox = useMemo(() => {
    const lista = eventos.map((e) => ({ e, q: proximaOcorrencia(e, agora) })).filter((x) => x.q && x.q >= agora).sort((a, b) => +a.q! - +b.q!);
    return lista[0] || null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventos, minuto]);
  if (!prox) return null;
  const c = contagem(prox.q!, agora);
  const emBreve = c.total < 3600 * 3;
  return (
    <Link href={`/agenda/${prox.e.id}`} className="proximo-encontro cartao">
      <div className="proximo-topo"><span className="proximo-icone"><CalendarDays size={21} /></span><span className="rotulo">Próximo encontro</span><ArrowUpRight size={19} className="ml-auto text-suave" /></div>
      <div className="proximo-data">{DIAS[prox.q!.getDay()]} · {horaCurta(prox.e.hora) || 'Horário a confirmar'}</div>
      <h3 className="titulo text-xl">{prox.e.titulo}</h3>
      {prox.e.local && <p className="suave text-sm flex items-center gap-1 mt-1"><MapPin size={15} />{prox.e.local}</p>}
      <span className={'proximo-prazo ' + (emBreve ? 'em-breve' : '')}>{c.d > 0 ? `Em ${c.d} dia${c.d === 1 ? '' : 's'}` : c.h > 0 ? `Em ${c.h} h` : 'Começa em breve'}</span>
    </Link>
  );
}

function Avisos({ avisos }: { avisos: Aviso[] }) {
  const cor = { urgente: 'border-l-perigo', importante: 'border-l-ouro', normal: 'border-l-acento' };
  return (
    <Secao titulo="Avisos" href="/avisos">
      <div className="space-y-3">
        {avisos.slice(0, 3).map((a) => (
          <Link key={a.id} href={`/avisos/${a.id}`} className={`cartao-plano block p-4 border-l-4 ${cor[a.urgencia] || cor.normal}`}>
            <div className="flex items-center gap-2">{a.fixado && <span className="chip chip-neutro">📌 fixado</span>}<small className="suave text-xs">{tempoRelativo(a.criado_em)}</small></div>
            <b className="block font-semibold mt-1">{a.titulo}</b>
            <p className="suave text-sm linha-clamp-2 mt-0.5">{a.texto}</p>
          </Link>
        ))}
      </div>
    </Secao>
  );
}

function CartaoDevocional({ d }: { d: Devocional }) {
  return (
    <Secao titulo="Devocional" href="/devocional" acao="Ver todos">
      <Link href={`/devocional/${d.id}`} className="cartao block overflow-hidden">
        {d.imagem && <img src={d.imagem} alt="" className="w-full h-44 object-cover" />}
        <div className="p-5">
          <p className="rotulo">{d.data === hojeISO() ? 'Hoje' : dataLonga(d.data)}</p>
          <h3 className="titulo text-[22px] mt-1">{d.titulo}</h3>
          <p className="texto-leitura !text-[17px] mt-3 italic text-suave">“{d.versiculo}”</p>
          <p className="font-marca text-xs font-semibold tracking-wide mt-1 text-acento">{d.referencia}</p>
          <span className="btn btn-suave btn-sm mt-4">Ler o devocional</span>
        </div>
      </Link>
    </Secao>
  );
}

function Sermoes({ sermoes }: { sermoes: Sermao[] }) {
  const serie = sermoes[0]?.serie;
  return (
    <Secao titulo={serie ? `Série: ${serie}` : 'Últimas mensagens'} href="/midia">
      <div className="rolo">
        {sermoes.map((s) => <CartaoSermao key={s.id} s={s} />)}
      </div>
    </Secao>
  );
}

function CartaoCampanha({ c }: { c: Campanha }) {
  const pct = c.meta > 0 ? Math.round((c.arrecadado / c.meta) * 100) : 0;
  return (
    <Link href={`/campanhas/${c.id}`} className="cartao block mt-6 overflow-hidden">
      {c.imagem && <img src={c.imagem} alt="" className="w-full h-36 object-cover" />}
      <div className="p-5">
        <div className="flex items-center justify-between"><p className="rotulo">Campanha</p><span className="chip">{pct}% da meta</span></div>
        <h3 className="titulo text-[20px] mt-1">{c.titulo}</h3>
        <Progresso valor={pct} className="mt-3" />
        <p className="suave text-sm mt-2">{dinheiro(c.arrecadado)} de {dinheiro(c.meta)}</p>
      </div>
    </Link>
  );
}

function Aniversariantes({ lista }: { lista: Aniversariante[] }) {
  const hoje = new Date().getDate();
  return (
    <Secao titulo="Aniversariantes do mês" href="/aniversariantes">
      <div className="rolo">
        {lista.slice(0, 12).map((a) => (
          <div key={a.id} className={`cartao-plano w-[120px] p-3 text-center ${a.dia === hoje ? 'ring-2 ring-acento' : ''}`}>
            <Avatar nome={a.nome} foto={a.foto} tamanho={48} className="mx-auto" />
            <b className="block text-sm font-semibold mt-2 truncate">{a.nome.split(' ')[0]}</b>
            <small className="suave text-xs flex items-center justify-center gap-1"><Cake size={12} />dia {a.dia}</small>
          </div>
        ))}
      </div>
    </Secao>
  );
}

function ConviteEntrar() {
  return (
    <div className="grad rounded-[26px] p-6 mt-7 relative overflow-hidden">
      <Users className="absolute -right-4 -bottom-4 opacity-15" size={140} />
      <h3 className="display text-2xl">Faça parte da família</h3>
      <p className="text-white/85 text-sm mt-1 max-w-[320px]">Entre para pedir oração, ofertar, ver suas escalas, se inscrever em eventos e muito mais.</p>
      <div className="flex gap-2 mt-4">
        <Link href="/entrar" className="btn bg-white text-[#0b2a35] btn-sm">Entrar ou criar conta</Link>
        <Link href="/visitante" className="btn vidro btn-sm text-white">Sou visitante</Link>
      </div>
    </div>
  );
}
