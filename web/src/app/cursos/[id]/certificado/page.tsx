'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Printer, Share2 } from 'lucide-react';
import { useAuth, useConfig, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { dataLonga, hojeISO } from '@/lib/datas';
import type { Curso } from '@/lib/tipos';
import { BotaoVoltar, Esqueleto } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';
import { Certificado } from '@/components/Certificado';

function Conteudo() {
  const { id } = useParams<{ id: string }>();
  const { perfil } = useAuth(); const cfg = useConfig(); const { toast } = useToast();
  const [c, setC] = useState<Curso | null>(null); const [cert, setCert] = useState<{ numero: number; emitido_em: string; nome: string } | null>(null); const [erro, setErro] = useState('');
  useEffect(() => {
    if (!perfil) return;
    (async () => {
      try {
        const { data: curso } = await supabase().from('ibnm_cursos').select('*').eq('id', id).maybeSingle(); setC(curso as Curso);
        const { data: ex } = await supabase().from('ibnm_certificados').select('numero,emitido_em,nome').eq('curso_id', id).eq('user_id', perfil.id).maybeSingle();
        if (ex) return setCert(ex);
        // confere conclusão antes de emitir
        const { data: aulas } = await supabase().from('ibnm_aulas').select('id').eq('curso_id', id).eq('publicado', true);
        const { data: prog } = await supabase().from('ibnm_progresso').select('aula_id').in('aula_id', (aulas || []).map((a) => a.id));
        if (!aulas?.length || (prog || []).length < aulas.length) return setErro('Conclua todas as aulas para emitir o certificado.');
        const { data: novo, error } = await supabase().from('ibnm_certificados').insert({ curso_id: id, nome: perfil.nome }).select('numero,emitido_em,nome').single(); if (error) throw error;
        setCert(novo); toast('Certificado emitido! 🎓');
      } catch (e) { setErro(mensagemErro(e)); }
    })();
  }, [id, perfil, toast]);
  if (erro) return <div><BotaoVoltar /><p className="cartao p-5 text-sm">{erro}</p></div>;
  if (!c || !cert) return <Esqueleto n={1} altura={300} />;
  const url = `https://ibnm.vercel.app/certificado/${cert.numero}`;
  const compartilhar = async () => { const t = `🎓 Concluí o curso *${c.titulo}* na ${cfg.nome}!\nCertificado nº ${cert.numero}: ${url}`; if (navigator.share) { try { await navigator.share({ text: t }); } catch { /* ok */ } } else { await navigator.clipboard.writeText(t); toast('Copiado!'); } };
  return (
    <div className="anim-entrar">
      <div className="nao-imprimir"><BotaoVoltar /></div>
      <Certificado nome={cert.nome || perfil?.nome || ''} curso={c} numero={cert.numero} data={dataLonga(cert.emitido_em.slice(0, 10) || hojeISO())} igreja={cfg.nome} pastor={cfg.pastor} url={url} />
      <div className="flex gap-2 mt-5 nao-imprimir"><button className="btn btn-sec flex-1" onClick={() => window.print()}><Printer size={18} />Imprimir / PDF</button><button className="btn btn-prim flex-1" onClick={compartilhar}><Share2 size={18} />Compartilhar</button></div>
      <p className="suave text-xs text-center mt-3 nao-imprimir">Qualquer pessoa pode validar este certificado em {url.replace('https://', '')}</p>
    </div>
  );
}
export default function Pagina() { return <RequerLogin titulo="seu certificado"><Conteudo /></RequerLogin>; }
