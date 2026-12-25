import Link from 'next/link';
export const metadata = { title: 'Sem conexão' };
export default function PaginaOffline() {
  return (
    <div className="anim-entrar cartao p-8 text-center mt-10">
      <div className="text-5xl">📴</div>
      <h1 className="display text-2xl mt-3">Você está sem internet</h1>
      <p className="suave mt-2">A Bíblia, seus favoritos e planos continuam funcionando. O resto volta assim que a conexão retornar.</p>
      <Link href="/biblia" className="btn btn-prim mt-6">Abrir a Bíblia</Link>
    </div>
  );
}
