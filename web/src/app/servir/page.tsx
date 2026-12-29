'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { HeartHandshake } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Campo, Entrada, AreaTexto, Botao } from '@/components/ui';
import Link from 'next/link';

export const AREAS: { v: string; e: string; t: string }[] = [
  { v: 'louvor', e: '🎸', t: 'Louvor' }, { v: 'recepcao', e: '🤝', t: 'Recepção' }, { v: 'kids', e: '🧒', t: 'Infantil' }, { v: 'midia', e: '📷', t: 'Mídia' }, { v: 'som', e: '🎚️', t: 'Som' },
  { v: 'intercessao', e: '🙏', t: 'Intercessão' }, { v: 'ensino', e: '📖', t: 'Ensino / EBD' }, { v: 'acao_social', e: '🍞', t: 'Ação social' }, { v: 'cozinha', e: '🍲', t: 'Cozinha' }, { v: 'limpeza', e: '🧹', t: 'Limpeza / zeladoria' }, { v: 'visitacao', e: '🏠', t: 'Visitação' }, { v: 'jovens', e: '🔥', t: 'Jovens' },
];

export default function PaginaServir() {
  const { logado, perfil } = useAuth(); const { toast } = useToast(); const router = useRouter();
  const [areas, setAreas] = useState<string[]>([]); const [disp, setDisp] = useState(''); const [exp, setExp] = useState(''); const [tel, setTel] = useState(''); const [ocupado, setOcupado] = useState(false); const [feito, setFeito] = useState(false);
  const alternar = (v: string) => setAreas((a) => a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
  const enviar = async () => {
    if (!logado) return router.push('/entrar?voltar=/servir');
    if (!areas.length) return toast('Escolha pelo menos uma área.', 'erro');
    setOcupado(true);
    try { const { error } = await supabase().from('ibnm_voluntarios').insert({ nome: perfil?.nome || '', telefone: tel || perfil?.telefone || '', areas, disponibilidade: disp.trim(), experiencia: exp.trim() }); if (error) throw error; setFeito(true); }
    catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Quero servir" sub="Cada um exerça o dom que recebeu para servir os outros (1 Pedro 4:10)" />
      <Link href="/voluntariado" className="btn btn-sec btn-bloco mb-4">Ver oportunidades de servir</Link>
      {feito ? <div className="cartao p-6 text-center"><div className="text-4xl">🙌</div><b className="display text-xl block mt-2">Que alegria!</b><p className="suave text-sm mt-1">Recebemos seu interesse. O líder da área vai falar com você em breve.</p><Link href="/" className="btn btn-sec mt-4">Voltar ao início</Link></div> : (
        <>
          <p className="rotulo mb-2 pl-1">Em que áreas você gostaria de servir?</p>
          <div className="grid grid-cols-2 gap-2">
            {AREAS.map((a) => <button key={a.v} onClick={() => alternar(a.v)} className={`cartao p-3 flex items-center gap-2 text-left border-2 ${areas.includes(a.v) ? 'border-acento bg-acento-suave' : 'border-transparent'}`}><span className="text-2xl">{a.e}</span><b className="font-semibold text-sm">{a.t}</b></button>)}
          </div>
          <div className="cartao p-5 mt-4">
            <Campo rotulo="Quando você pode?"><Entrada value={disp} onChange={(e) => setDisp(e.target.value)} placeholder="Ex.: domingos pela manhã, quartas à noite" /></Campo>
            <Campo rotulo="Já tem experiência? (opcional)"><AreaTexto rows={3} value={exp} onChange={(e) => setExp(e.target.value)} placeholder="Conte um pouco: já serviu em outra igreja, toca algum instrumento…" /></Campo>
            <Campo rotulo="WhatsApp"><Entrada value={tel} onChange={(e) => setTel(e.target.value)} placeholder={perfil?.telefone || '(85) 9…'} /></Campo>
            <Botao bloco ocupado={ocupado} onClick={enviar}><HeartHandshake size={18} />{logado ? 'Quero servir!' : 'Entrar para continuar'}</Botao>
          </div>
        </>
      )}
    </div>
  );
}
