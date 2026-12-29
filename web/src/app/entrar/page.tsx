'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase, mensagemErro } from '@/lib/supabase';
import { useAuth, useConfig, useToast } from '@/hooks/useApp';
import { Botao, Campo, Entrada } from '@/components/ui';

function caminhoSeguro(valor: string | null): string {
  if (!valor || !valor.startsWith('/') || valor.startsWith('//') || /[\\\x00-\x1f]/.test(valor)) return '/';
  try {
    const u = new URL(valor, 'https://ibnm.invalid');
    if (u.origin !== 'https://ibnm.invalid' || u.pathname === '/entrar') return '/';
    return u.pathname + u.search + u.hash;
  } catch { return '/'; }
}

function Conteudo() {
  const sp = useSearchParams(); const router = useRouter();
  const voltar = caminhoSeguro(sp.get('voltar'));
  const { logado, pronto } = useAuth();
  const cfg = useConfig(); const { toast } = useToast();
  const [aba, setAba] = useState<'entrar' | 'criar' | 'esqueci'>('entrar');
  const [email, setEmail] = useState(''); const [senha, setSenha] = useState(''); const [nome, setNome] = useState(''); const [tel, setTel] = useState(''); const [nasc, setNasc] = useState('');
  const [ocupado, setOcupado] = useState(false); const [erro, setErro] = useState('');

  useEffect(() => {
    const fragmento = new URLSearchParams(location.hash.slice(1));
    const falha = sp.get('error_description') || fragmento.get('error_description') || sp.get('error') || fragmento.get('error');
    if (falha) {
      sessionStorage.removeItem('ibnm3.google.voltar');
      setErro('Não foi possível entrar com Google. Tente novamente ou use e-mail.');
      history.replaceState(null, '', '/entrar' + (sp.get('voltar') ? '?voltar=' + encodeURIComponent(voltar) : ''));
    }
    if (pronto && logado) {
      const destino = sessionStorage.getItem('ibnm3.google.voltar');
      sessionStorage.removeItem('ibnm3.google.voltar');
      router.replace(destino ? caminhoSeguro(destino) : voltar);
    }
  }, [pronto, logado, router, voltar, sp]);

  const google = async () => {
    setOcupado(true);
    try { setErro(''); sessionStorage.setItem('ibnm3.google.voltar', voltar); const { error } = await supabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/entrar` } }); if (error) throw error; }
    catch (e) { sessionStorage.removeItem('ibnm3.google.voltar'); setErro(mensagemErro(e)); setOcupado(false); }
  };
  const entrar = async () => {
    sessionStorage.removeItem('ibnm3.google.voltar'); setErro(''); setOcupado(true);
    try { const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password: senha }); if (error) throw error; toast('Bem-vindo(a) de volta! 👋'); router.replace(voltar); }
    catch (e) { setErro(mensagemErro(e)); } finally { setOcupado(false); }
  };
  const criar = async () => {
    setErro('');
    if (nome.trim().length < 3) return setErro('Digite seu nome completo.');
    if (senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.');
    setOcupado(true);
    try {
      const { data, error } = await supabase().auth.signUp({ email: email.trim(), password: senha, options: { data: { nome: nome.trim(), telefone: tel, nascimento: nasc || null } } });
      if (error) throw error;
      if (data.session) { await supabase().from('ibnm_perfis').upsert({ id: data.user!.id, nome: nome.trim(), email: email.trim(), telefone: tel, nascimento: nasc || null, origem: 'email' }, { onConflict: 'id' }); toast('Conta criada! Seja bem-vindo(a) 🎉'); router.replace(voltar); }
      else { toast('Enviamos um e-mail de confirmação. Confira sua caixa de entrada.'); setAba('entrar'); }
    } catch (e) { setErro(mensagemErro(e)); } finally { setOcupado(false); }
  };
  const esqueci = async () => {
    setErro(''); setOcupado(true);
    try { const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/perfil?senha=1` }); if (error) throw error; toast('Enviamos um link para redefinir a senha.'); setAba('entrar'); }
    catch (e) { setErro(mensagemErro(e)); } finally { setOcupado(false); }
  };

  return (
    <div className="login-pagina min-h-dvh flex flex-col">
      <div className="login-hero hero relative px-6 pt-12 pb-16 safe-top overflow-hidden">
        <div className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(90% 70% at 90% 0%, rgba(127,240,220,.4), transparent 60%)' }} />
        <Link href="/" className="relative text-white/80 text-sm font-semibold inline-flex items-center gap-0.5"><ChevronLeft size={16} />Voltar ao app</Link>
        <img src="/icons/logo-claro.png" alt="" className="relative w-16 h-16 mt-6 rounded-2xl object-contain" />
        <h1 className="relative display text-[34px] mt-4 text-white">{aba === 'criar' ? 'Criar minha conta' : aba === 'esqueci' ? 'Recuperar senha' : 'Que bom ter você aqui'}</h1>
        <p className="relative text-white/80 mt-1">{cfg.nome}</p>
      </div>
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="login-form flex-1 bg-fundo rounded-t-[32px] -mt-8 relative px-6 pt-7 pb-10 max-w-[560px] w-full mx-auto">
        {aba !== 'esqueci' && (
          <>
            <button className="btn btn-sec btn-bloco" onClick={google} disabled={ocupado}><svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.2 0 11.6-2 15.4-5.6l-7.5-5.8c-2.1 1.4-4.8 2.3-7.9 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>Continuar com Google</button>
            <div className="flex items-center gap-3 my-5"><span className="divisor flex-1" /><span className="suave text-xs">ou com e-mail</span><span className="divisor flex-1" /></div>
          </>
        )}
        {aba === 'criar' && <Campo rotulo="Nome completo"><Entrada value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" /></Campo>}
        <Campo rotulo="E-mail"><Entrada type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Campo>
        {aba !== 'esqueci' && <Campo rotulo="Senha"><Entrada type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete={aba === 'criar' ? 'new-password' : 'current-password'} onKeyDown={(e) => e.key === 'Enter' && (aba === 'criar' ? criar() : entrar())} /></Campo>}
        {aba === 'criar' && (
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="WhatsApp"><Entrada inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="85 9…" /></Campo>
            <Campo rotulo="Nascimento"><Entrada type="date" value={nasc} onChange={(e) => setNasc(e.target.value)} /></Campo>
          </div>
        )}
        {erro && <p className="text-perigo text-sm font-semibold mb-3">{erro}</p>}
        {aba === 'entrar' && <><Botao bloco ocupado={ocupado} onClick={entrar}>Entrar</Botao><button className="suave text-sm mt-3 block mx-auto" onClick={() => setAba('esqueci')}>Esqueci minha senha</button></>}
        {aba === 'criar' && <Botao bloco ocupado={ocupado} onClick={criar}>Criar conta</Botao>}
        {aba === 'esqueci' && <Botao bloco ocupado={ocupado} onClick={esqueci}>Enviar link</Botao>}
        <p className="suave text-sm text-center mt-6">
          {aba === 'entrar' ? <>Ainda não tem conta? <button className="text-acento font-semibold" onClick={() => setAba('criar')}>Criar agora</button></> : <>Já tem conta? <button className="text-acento font-semibold" onClick={() => setAba('entrar')}>Entrar</button></>}
        </p>
        <p className="suave text-[11px] text-center mt-6">Ao continuar você concorda com a <Link href="/privacidade" className="underline">política de privacidade</Link>.</p>
      </motion.div>
    </div>
  );
}

export default function PaginaEntrar() { return <Suspense fallback={null}><Conteudo /></Suspense>; }
