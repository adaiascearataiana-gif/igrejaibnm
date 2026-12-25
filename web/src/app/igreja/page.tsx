'use client';
import { MapPin, Phone, Mail, Globe, MessageCircle, Clock } from 'lucide-react';
import { Instagram, Youtube, Facebook } from '@/components/ui/marcas';
import { useConfig } from '@/hooks/useApp';
import { Cabecalho, Rico } from '@/components/ui';
import Link from 'next/link';

export default function PaginaIgreja() {
  const c = useConfig();
  const endereco = [c.endereco, c.numero, c.bairro, c.cidade && `${c.cidade}${c.uf ? '/' + c.uf : ''}`].filter(Boolean).join(', ');
  const maps = c.links?.maps || (endereco ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}` : '');
  const zap = c.whatsapp ? `https://wa.me/${c.whatsapp.replace(/\D/g, '').replace(/^(?!55)/, '55')}` : '';
  return (
    <div className="anim-entrar">
      <div className="hero rounded-[28px] p-6 relative overflow-hidden text-center">
        <img src="/icons/logo-claro.png" alt="" className="w-20 h-20 mx-auto rounded-2xl object-contain" />
        <h1 className="display text-[28px] mt-3">{c.nome}</h1>
        {c.pastor && <p className="text-white/80 mt-1">{/^(pr|pra|pastor)/i.test(c.pastor) ? c.pastor : `Pastor ${c.pastor}`}</p>}
        {c.boas_vindas && <p className="texto-leitura !text-[17px] italic text-white/85 mt-4">“{c.boas_vindas}”</p>}
      </div>
      {c.horarios?.length > 0 && (
        <section className="mt-6"><p className="rotulo mb-2 pl-1">Nossos encontros</p><div className="cartao overflow-hidden divide-y divide-borda">{c.horarios.map((h, i) => <div key={i} className="flex items-center gap-3 px-4 py-3"><Clock size={18} className="text-acento flex-none" /><div className="flex-1"><b className="font-semibold block">{h.titulo}</b><small className="suave text-xs">{h.dia} · {h.hora}</small></div></div>)}</div></section>
      )}
      <section className="mt-6"><p className="rotulo mb-2 pl-1">Onde estamos</p>
        <div className="cartao p-4">{endereco ? <p className="flex items-start gap-2"><MapPin size={18} className="text-acento flex-none mt-0.5" />{endereco}{c.cep && <span className="suave"> · CEP {c.cep}</span>}</p> : <p className="suave">Endereço em breve.</p>}{maps && <a className="btn btn-sec btn-sm mt-3" href={maps} target="_blank" rel="noopener">Como chegar</a>}</div>
      </section>
      {c.congregacoes && c.congregacoes.length > 0 && (
        <section className="mt-6"><p className="rotulo mb-2 pl-1">Congregações</p><div className="space-y-2">{c.congregacoes.map((g, i) => <div key={i} className="cartao-plano p-4"><b className="font-semibold block">{g.nome}</b>{g.endereco && <small className="suave text-sm block">{g.endereco}</small>}{g.horario && <small className="suave text-xs">{g.horario}</small>}</div>)}</div></section>
      )}
      <section className="mt-6"><p className="rotulo mb-2 pl-1">Fale conosco</p>
        <div className="grid grid-cols-2 gap-2">
          {zap && <a className="btn btn-sec" href={zap} target="_blank" rel="noopener"><MessageCircle size={18} />WhatsApp</a>}
          {c.telefone && <a className="btn btn-sec" href={`tel:${c.telefone.replace(/\D/g, '')}`}><Phone size={18} />Ligar</a>}
          {c.email && <a className="btn btn-sec" href={`mailto:${c.email}`}><Mail size={18} />E-mail</a>}
          {c.links?.instagram && <a className="btn btn-sec" href={c.links.instagram} target="_blank" rel="noopener"><Instagram size={18} />Instagram</a>}
          {c.links?.youtube && <a className="btn btn-sec" href={c.links.youtube} target="_blank" rel="noopener"><Youtube size={18} />YouTube</a>}
          {c.links?.facebook && <a className="btn btn-sec" href={c.links.facebook} target="_blank" rel="noopener"><Facebook size={18} />Facebook</a>}
          {c.links?.site && <a className="btn btn-sec" href={c.links.site} target="_blank" rel="noopener"><Globe size={18} />Site</a>}
        </div>
      </section>
      <Link href="/visitante" className="grad rounded-[22px] p-5 mt-6 block"><b className="display text-xl block">É sua primeira vez? 👋</b><p className="text-white/85 text-sm mt-1">Deixe seu contato para a gente te receber com carinho.</p></Link>
      {c.oferta?.texto && <Rico texto={c.oferta.texto} className="suave text-sm mt-6" />}
    </div>
  );
}
