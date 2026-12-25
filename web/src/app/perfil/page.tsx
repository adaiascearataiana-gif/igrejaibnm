'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Camera, LogOut, Save, KeyRound } from 'lucide-react';
import { useAuth, useToast } from '@/hooks/useApp';
import { supabase, mensagemErro } from '@/lib/supabase';
import { Cabecalho, Avatar, Campo, Entrada, Selecao, Botao, Folha } from '@/components/ui';
import { RequerLogin } from '@/components/shell/RequerLogin';
import Link from 'next/link';

function Conteudo() {
  const { perfil, recarregarPerfil, sair } = useAuth(); const { toast } = useToast();
  const sp = useSearchParams();
  const [f, setF] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState(false);
  const [senhaAberta, setSenhaAberta] = useState(sp.get('senha') === '1'); const [senha, setSenha] = useState('');
  useEffect(() => { if (perfil) setF({ nome: perfil.nome || '', telefone: perfil.telefone || '', nascimento: perfil.nascimento || '', casamento: perfil.casamento || '', estado_civil: perfil.estado_civil || '', endereco: perfil.endereco || '', numero: perfil.numero || '', bairro: perfil.bairro || '', cidade: perfil.cidade || '', cep: perfil.cep || '', ministerio: perfil.ministerio || '', batismo: perfil.batismo || '', membro_desde: perfil.membro_desde || '' }); }, [perfil]);
  const c = (k: string) => ({ value: f[k] || '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value }) });

  const salvar = async () => {
    setOcupado(true);
    try {
      const dados: Record<string, string | null> = { ...f };
      ['nascimento', 'casamento', 'batismo', 'membro_desde'].forEach((k) => { dados[k] = f[k] || null; });
      const { error } = await supabase().from('ibnm_perfis').update(dados).eq('id', perfil!.id); if (error) throw error;
      await recarregarPerfil(); toast('Dados salvos ✅');
    } catch (e) { toast(mensagemErro(e), 'erro'); } finally { setOcupado(false); }
  };
  const foto = async (file?: File) => {
    if (!file || !perfil) return;
    toast('Enviando foto…');
    const caminho = `perfis/${perfil.id}/${Date.now()}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`;
    const { error } = await supabase().storage.from('igreja-publico').upload(caminho, file, { upsert: true });
    if (error) return toast(mensagemErro(error), 'erro');
    const url = supabase().storage.from('igreja-publico').getPublicUrl(caminho).data.publicUrl;
    await supabase().from('ibnm_perfis').update({ foto_url: url }).eq('id', perfil.id); await recarregarPerfil(); toast('Foto atualizada 📷');
  };
  const trocarSenha = async () => { if (senha.length < 6) return toast('Mínimo de 6 caracteres.', 'erro'); const { error } = await supabase().auth.updateUser({ password: senha }); if (error) toast(mensagemErro(error), 'erro'); else { toast('Senha alterada!'); setSenhaAberta(false); setSenha(''); } };

  if (!perfil) return null;
  return (
    <div className="anim-entrar">
      <Cabecalho titulo="Meu perfil" direita={<button className="btn btn-sec btn-sm" onClick={async () => { await sair(); location.href = '/'; }}><LogOut size={16} />Sair</button>} />
      <div className="cartao p-5 flex items-center gap-4">
        <label className="relative cursor-pointer"><Avatar nome={perfil.nome} foto={perfil.foto_url} tamanho={76} /><span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-texto text-fundo flex items-center justify-center"><Camera size={14} /></span><input type="file" accept="image/*" className="hidden" onChange={(e) => foto(e.target.files?.[0])} /></label>
        <div className="min-w-0"><b className="titulo text-xl block truncate">{perfil.nome}</b><small className="suave text-sm block truncate">{perfil.email}</small>{perfil.matricula && <small className="chip chip-neutro mt-1">nº {perfil.matricula}</small>}</div>
      </div>
      <Link href="/carteirinha" className="btn btn-suave btn-bloco mt-3">🪪 Ver minha carteirinha</Link>

      <div className="cartao-plano p-4 mt-5">
        <p className="rotulo mb-3">Meus dados</p>
        <Campo rotulo="Nome completo"><Entrada {...c('nome')} /></Campo>
        <div className="grid grid-cols-2 gap-3"><Campo rotulo="WhatsApp"><Entrada inputMode="tel" {...c('telefone')} /></Campo><Campo rotulo="Nascimento"><Entrada type="date" {...c('nascimento')} /></Campo></div>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Estado civil"><Selecao {...c('estado_civil')}><option value="">—</option><option>Solteiro(a)</option><option>Casado(a)</option><option>Viúvo(a)</option><option>Divorciado(a)</option></Selecao></Campo>
          <Campo rotulo="Casamento"><Entrada type="date" {...c('casamento')} /></Campo>
        </div>
        <Campo rotulo="Endereço"><Entrada {...c('endereco')} /></Campo>
        <div className="grid grid-cols-3 gap-3"><Campo rotulo="Número"><Entrada {...c('numero')} /></Campo><Campo rotulo="Bairro"><Entrada {...c('bairro')} /></Campo><Campo rotulo="CEP"><Entrada inputMode="numeric" {...c('cep')} /></Campo></div>
        <Campo rotulo="Cidade"><Entrada {...c('cidade')} /></Campo>
      </div>
      <div className="cartao-plano p-4 mt-4">
        <p className="rotulo mb-3">Na igreja</p>
        <Campo rotulo="Ministério / grupo"><Entrada {...c('ministerio')} placeholder="Ex.: Louvor, Kids, Recepção" /></Campo>
        <div className="grid grid-cols-2 gap-3"><Campo rotulo="Batismo"><Entrada type="date" {...c('batismo')} /></Campo><Campo rotulo="Membro desde"><Entrada type="date" {...c('membro_desde')} /></Campo></div>
      </div>
      <Botao bloco className="mt-4" ocupado={ocupado} onClick={salvar}><Save size={18} />Salvar alterações</Botao>
      <button className="btn btn-fantasma btn-bloco mt-2" onClick={() => setSenhaAberta(true)}><KeyRound size={18} />Trocar senha</button>
      <Folha aberta={senhaAberta} aoFechar={() => setSenhaAberta(false)} titulo="Nova senha">
        <Campo rotulo="Nova senha"><Entrada type="password" value={senha} onChange={(e) => setSenha(e.target.value)} /></Campo>
        <Botao bloco onClick={trocarSenha}>Salvar senha</Botao>
      </Folha>
    </div>
  );
}
export default function PaginaPerfil() { return <RequerLogin titulo="Meu perfil"><Suspense fallback={null}><Conteudo /></Suspense></RequerLogin>; }
