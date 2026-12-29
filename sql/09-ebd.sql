-- Aproveita salas, matrículas e chamadas existentes da EBD.
begin;
-- Estrutura compatível com instalações que ainda não possuem a EBD.
create table if not exists public.ibnm_ebd_salas (
  id uuid primary key default gen_random_uuid(), nome text not null,
  descricao text not null default '', faixa text not null default '', local text not null default '',
  icone text not null default '📘', ordem integer not null default 100, ativo boolean not null default true,
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_ebd_matriculas (
  id uuid primary key default gen_random_uuid(), sala_id uuid not null references public.ibnm_ebd_salas(id) on delete cascade,
  user_id uuid references public.ibnm_perfis(id) on delete set null, nome text not null default '',
  papel text not null default 'aluno' check(papel in ('aluno','professor')),
  status text not null default 'ativo' check(status in ('pendente','ativo','inativo')),
  nascimento date, telefone text not null default '', responsavel text not null default '', observacao text not null default '',
  criado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now()
);
create table if not exists public.ibnm_ebd_aulas (
  id uuid primary key default gen_random_uuid(), sala_id uuid not null references public.ibnm_ebd_salas(id) on delete cascade,
  data date not null, tema text not null default '', professor text not null default '',
  matriculados integer not null default 0 check(matriculados>=0), presentes integer not null default 0 check(presentes>=0),
  visitantes integer not null default 0 check(visitantes>=0), biblias integer not null default 0 check(biblias>=0),
  revistas integer not null default 0 check(revistas>=0), oferta numeric not null default 0 check(oferta>=0),
  observacao text not null default '', criado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now(), unique(sala_id,data)
);
create table if not exists public.ibnm_ebd_presencas (
  aula_id uuid not null references public.ibnm_ebd_aulas(id) on delete cascade,
  matricula_id uuid not null references public.ibnm_ebd_matriculas(id) on delete cascade,
  presente boolean not null default false, primary key(aula_id,matricula_id)
);
create or replace function public.ibnm_ebd_professor(p_sala uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.ibnm_ebd_matriculas where sala_id=p_sala and user_id=auth.uid() and papel='professor' and status='ativo');
$$;
create or replace function public.ibnm_ebd_gestor(p_sala uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select public.ibnm_tem_secao('ebd') or public.ibnm_ebd_professor(p_sala);
$$;
create or replace function public.ibnm_ebd_membro(p_sala uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.ibnm_ebd_matriculas where sala_id=p_sala and user_id=auth.uid() and status='ativo');
$$;
create or replace function public.ibnm_ebd_gestor_aula(p_aula uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.ibnm_ebd_aulas where id=p_aula and public.ibnm_ebd_gestor(sala_id));
$$;
create or replace function public.ibnm_ebd_minha_matricula(p_matricula uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.ibnm_ebd_matriculas where id=p_matricula and user_id=auth.uid());
$$;
grant execute on function public.ibnm_ebd_professor(uuid),public.ibnm_ebd_gestor(uuid),public.ibnm_ebd_membro(uuid),
  public.ibnm_ebd_gestor_aula(uuid),public.ibnm_ebd_minha_matricula(uuid) to authenticated;
alter table public.ibnm_ebd_salas enable row level security;
alter table public.ibnm_ebd_matriculas enable row level security;
alter table public.ibnm_ebd_aulas enable row level security;
alter table public.ibnm_ebd_presencas enable row level security;
grant select,insert,update,delete on public.ibnm_ebd_salas,public.ibnm_ebd_matriculas,public.ibnm_ebd_aulas,public.ibnm_ebd_presencas to authenticated;
drop policy if exists ibnm_ebd_salas_ler on public.ibnm_ebd_salas;
grant select on public.ibnm_ebd_salas to anon;
create policy ibnm_ebd_salas_ler on public.ibnm_ebd_salas for select to anon,authenticated using(ativo or public.ibnm_tem_secao('ebd'));
drop policy if exists ibnm_ebd_salas_adm on public.ibnm_ebd_salas;
create policy ibnm_ebd_salas_adm on public.ibnm_ebd_salas for all to authenticated using(public.ibnm_tem_secao('ebd')) with check(public.ibnm_tem_secao('ebd'));
drop policy if exists ibnm_ebd_matriculas_gerir on public.ibnm_ebd_matriculas;
create policy ibnm_ebd_matriculas_gerir on public.ibnm_ebd_matriculas for all to authenticated using(public.ibnm_ebd_gestor(sala_id)) with check(public.ibnm_ebd_gestor(sala_id));
drop policy if exists ibnm_ebd_aulas_gerir on public.ibnm_ebd_aulas;
create policy ibnm_ebd_aulas_gerir on public.ibnm_ebd_aulas for all to authenticated using(public.ibnm_ebd_gestor(sala_id)) with check(public.ibnm_ebd_gestor(sala_id));
drop policy if exists ibnm_ebd_aulas_ler on public.ibnm_ebd_aulas;
create policy ibnm_ebd_aulas_ler on public.ibnm_ebd_aulas for select to authenticated using(public.ibnm_ebd_gestor(sala_id) or public.ibnm_ebd_membro(sala_id));
drop policy if exists ibnm_ebd_presencas_ler on public.ibnm_ebd_presencas;
create policy ibnm_ebd_presencas_ler on public.ibnm_ebd_presencas for select to authenticated using(public.ibnm_ebd_minha_matricula(matricula_id) or public.ibnm_ebd_gestor_aula(aula_id));

-- Professores consultam somente matrículas das próprias salas.
drop policy if exists ibnm_ebd_matriculas_ler on public.ibnm_ebd_matriculas;
create policy ibnm_ebd_matriculas_ler on public.ibnm_ebd_matriculas for select to authenticated
using (user_id=auth.uid() or public.ibnm_ebd_gestor(sala_id));

-- A chamada precisa pertencer à mesma sala da matrícula.
create or replace function public.ibnm_ebd_mesma_sala(p_aula uuid,p_matricula uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.ibnm_ebd_aulas a join public.ibnm_ebd_matriculas m
    on m.sala_id=a.sala_id where a.id=p_aula and m.id=p_matricula);
$$;
revoke all on function public.ibnm_ebd_mesma_sala(uuid,uuid) from public,anon;
grant execute on function public.ibnm_ebd_mesma_sala(uuid,uuid) to authenticated;
drop policy if exists ibnm_ebd_presencas_gerir on public.ibnm_ebd_presencas;
create policy ibnm_ebd_presencas_gerir on public.ibnm_ebd_presencas for all to authenticated
using (public.ibnm_ebd_gestor_aula(aula_id))
with check (public.ibnm_ebd_gestor_aula(aula_id) and public.ibnm_ebd_mesma_sala(aula_id,matricula_id));

create or replace function public.ibnm_ebd_buscar_perfis(p_busca text)
returns table(id uuid,nome text) language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.ibnm_tem_secao('ebd') then raise exception 'Acesso restrito' using errcode='42501'; end if;
  return query select p.id,p.nome from public.ibnm_perfis p where length(trim(p_busca))>=2
    and position(lower(trim(p_busca)) in lower(p.nome))>0 order by p.nome limit 15;
end $$;
revoke all on function public.ibnm_ebd_buscar_perfis(text) from public,anon;
grant execute on function public.ibnm_ebd_buscar_perfis(text) to authenticated;
do $$
declare t text;
begin
  foreach t in array array['ibnm_ebd_salas','ibnm_ebd_aulas'] loop
    execute format('drop trigger if exists ibnm_auditar on public.%I',t);
    execute format('create trigger ibnm_auditar after insert or update or delete on public.%I for each row execute function public.ibnm_auditar_alteracao()',t);
  end loop;
end $$;
commit;
