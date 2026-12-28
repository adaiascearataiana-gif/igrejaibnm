'use client';
import { Bookmark } from 'lucide-react';
import { alternarEvento, useEspacoPessoal } from '@/lib/espaco-pessoal';
import { useToast } from '@/hooks/useApp';

export function SalvarEvento({ id }: { id: string }) {
  const { eventos } = useEspacoPessoal();
  const { toast } = useToast();
  const salvo = eventos.includes(id);
  return <button className={`btn ${salvo ? 'btn-suave' : 'btn-sec'}`} aria-pressed={salvo} onClick={() => {
    if (!alternarEvento(id)) toast('Não foi possível salvar neste aparelho.', 'erro');
    else toast(salvo ? 'Evento removido da sua semana.' : 'Evento salvo na sua semana.');
  }}><Bookmark size={18} fill={salvo ? 'currentColor' : 'none'} />{salvo ? 'Salvo' : 'Salvar'}</button>;
}
