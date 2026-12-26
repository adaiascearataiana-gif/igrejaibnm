'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Sun, Radio, CalendarDays, HeartHandshake, Hand, Share2, Bookmark, Play, MapPin, ChevronRight, Users, Cake } from 'lucide-react';
import { useAuth, useConfig, useToast } from '@/hooks/useApp';
import { useDados, useRelogio } from '@/hooks/useDados';
import { useRadio } from '@/hooks/useRadio';
import { supabase } from '@/lib/supabase';
import { versiculoDoDia, Favoritos, type VersiculoDia } from '@/lib/biblia';
import { contagem, dataLonga, dinheiro, hojeISO, horaCurta, proximaOcorrencia, DIAS, tempoRelativo } from '@/lib/datas';
import type { Aniversariante, Aviso, Campanha, Devocional, Evento, Grupo, Sermao, Album } from '@/lib/tipos';
import { Esqueleto, Progresso, Secao, Avatar } from '@/components/ui';
import { CartaoSermao } from '@/components/midia/CartaoSermao';
import { CartaoComoEstou } from '@/components/Cuidado';
import { CartaoJornada } from '@/components/Jornada';

type Inicio = { devocional: Devocional | null; eventos: Evento[]; avisos: Aviso[]; sermoes: Sermao[]; grupos: Grupo[]; campanhas: Campanha[]; albuns: Album[]; aniversariantes: Aniversariante[] };

async function carregarInicio(logado: boolean): Promise<Inicio> {
  const sb = supabase(); const hoje = hojeISO();
  const [dev, ev, av, se, gr, ca, al, an] = await Promise.all([
    sb.from('ibnm_devocionais').select('*').eq('publicado', true).lte('data', hoje).order('data', { ascending: false }).limit(1),
    sb.from('ibnm_eventos').select('*').eq('publicado', true).or(`recorrente.eq.true,data.gte.${hoje}`).order('data', { ascending: true, nullsFirst: false }).limit(40),
    sb.from('ibnm_avisos').select('*').eq('publicado', true).or(`expira_em.is.null,expira_em.gte.${hoje}`).order('fixado', { ascending: false }).order('criado_em', { ascending: false }).limit(5),
    sb.from('ibnm_sermoes').select('*').eq('publicado', true).order('data', { ascending: false }).limit(6),
    sb.from('ibnm_grupos').select('*').eq('ativo', true).order('ordem').limit(12),
    sb.from('ibnm_campanhas').select('*').eq('ativa', true).order('criado_em', { ascending: false }).limit(2),
    sb.from('ibnm_albuns').select('*').eq('publicado', true).order('data', { ascending: false }).limit(4),
    logado ? sb.rpc('ibnm_aniversariantes') : Promise.resolve({ data: [] }),
  ]);
  return { devocional: dev.data?.[0] || null, eventos: ev.data || [], avisos: av.data || [], sermoes: se.data || [], grupos: gr.data || [], campanhas: ca.data || [], albuns: al.data || [], aniversariantes: (an.data as Aniversariante[]) || [] };
}

export default function PaginaInicio() {
  const { logado, perfil, pronto } = useAuth();
  const cfg = useConfig();
  const { dados, carregando } = useDados<Inicio>(pronto ? `inicio.${logado ? 'm' : 'v'}` : null, () => carregarInicio(logado), [logado]);
  const aoVivo = cfg.aovivo?.ativo || (cfg.radio?.ativa && cfg.radio?.ao_vivo);

  return (
    <div className="anim-entrar">
      <HeroVersiculo />

      {aoVivo && <CartaoAoVivo />}
      <CartaoComoEstou />

      <div className="rolo mt-4">
        <Atalho href="/biblia" Icone={BookOpen} texto="Bíblia" />
        <Atalho href="/devocional" Icone={Sun} texto="Devocional" />
        {cfg.radio?.ativa && <Atalho href="/radio" Icone={Radio} texto="Rádio" />}
        <Atalho href="/agenda" Icone={CalendarDays} texto="Agenda" />
        <Atalho href="/ofertar" Icone={HeartHandshake} texto="Ofertar" />
        <Atalho href="/oracao" Icone={Hand} texto="Oração" />
      </div>

      {!pronto || (carregando && !dados) ? <Esqueleto n={4} altura={110} className="mt-4" /> : dados && (
        <>
          {dados.grupos.length > 0 && <Stories grupos={dados.grupos} albuns={dados.albuns} />}
          <ProximoCulto eventos={dados.eventos} />
          {logado && <CartaoJornada />}
          {dados.avisos.length > 0 && <Avisos avisos={dados.avisos} />}
          {dados.devocional && <CartaoDevocional d={dados.devocional} />}
          {dados.sermoes.length > 0 && <Sermoes sermoes={dados.sermoes} />}
          {dados.campanhas.map((c) => <CartaoCampanha key={c.id} c={c} />)}
          {logado && dados.aniversariantes.length > 0 && <Aniversariantes lista={dados.aniversariantes} />}
          {!logado && <ConviteEntrar />}
          {logado && perfil && <AcessoRapidoMembro />}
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
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="hero relative overflow-hidden rounded-[28px] p-6 min-h-[300px] flex flex-col justify-end shadow-alta">
      <div className="absolute inset-0 opacity-60 pointer-events-none" style={{ background: 'radial-gradient(120% 80% at 85% 0%, rgba(127,240,220,.35) 0%, transparent 60%), radial-gradient(80% 60% at 10% 100%, rgba(0,93,152,.5) 0%, transparent 60%)' }} />
      <div className="absolute top-4 right-4 flex gap-1">
        <button onClick={compartilhar} className="vidro w-10 h-10 rounded-full flex items-center justify-center" aria-label="Compartilhar"><Share2 size={17} /></button>
        <button onClick={favoritar} className="vidro w-10 h-10 rounded-full flex items-center justify-center" aria-label="Favoritar"><Bookmark size={17} fill={fav ? 'currentColor' : 'none'} /></button>
      </div>
      <div className="relative">
        <p className="rotulo !text-[#7ff0dc]">Versículo do dia · {dataLonga(hojeISO())}</p>
        {v ? (
          <Link href={`/biblia/${v.ab}/${v.cap}?v=${v.v}`}>
            <h1 className="display text-[26px] sm:text-[30px] mt-2 text-white/95">“{v.texto}”</h1>
            <p className="font-marca font-semibold text-white/80 mt-3 tracking-wide">{v.ref} <span className="opacity-60">· ARA</span></p>
          </Link>
        ) : <div className="esqueleto h-24 mt-3 opacity-30" />}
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

function Atalho({ href, Icone, texto }: { href: string; Icone: typeof BookOpen; texto: string }) {
  return <Link href={href} className="pill"><Icone size={17} />{texto}</Link>;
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
    <Link href={`/agenda/${prox.e.id}`} className="cartao block mt-4 p-5">
      <p className="rotulo">Próximo encontro</p>
      <div className="flex items-end justify-between gap-3 mt-1">
        <div className="min-w-0">
          <h3 className="display text-[28px] leading-none">{DIAS[prox.q!.getDay()]} {horaCurta(prox.e.hora)}</h3>
          <p className="font-semibold mt-2 truncate">{prox.e.titulo}</p>
          {prox.e.local && <p className="suave text-sm flex items-center gap-1 mt-0.5"><MapPin size={14} />{prox.e.local}</p>}
        </div>
        <div className={`text-right flex-none ${emBreve ? 'text-acento' : 'text-suave'}`}>
          <p className="text-xs font-semibold">{c.total === 0 ? 'agora' : 'começa em'}</p>
          <p className="font-marca font-bold text-lg tabular-nums leading-tight">{c.d > 0 ? `${c.d}d ${c.h}h` : `${String(c.h).padStart(2, '0')}:${String(c.m).padStart(2, '0')}:${String(c.s).padStart(2, '0')}`}</p>
        </div>
      </div>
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
    <Secao titulo="Devocional" href="/devocional" acao="Anteriores">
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

function AcessoRapidoMembro() {
  const itens = [
    ['/notas', '📝', 'Notas do culto'], ['/cursos', '🎓', 'Cursos'], ['/escalas', '🗓️', 'Minhas escalas'], ['/grupos', '👥', 'Grupos'], ['/pastor?aba=agenda', '📅', 'Falar com o pastor'], ['/servir', '🙌', 'Quero servir'], ['/diretorio', '📒', 'Diretório'], ['/carteirinha', '🪪', 'Carteirinha'],
  ];
  return (
    <Secao titulo="Minha vida na igreja">
      <div className="grid grid-cols-2 gap-3">
        {itens.map(([h, ic, t]) => <Link key={h} href={h} className="cartao-plano p-4 flex items-center gap-3"><span className="text-2xl">{ic}</span><b className="font-semibold text-[15px]">{t}</b></Link>)}
      </div>
    </Secao>
  );
}
