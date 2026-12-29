-- Estudos em grupo e disponibilidade voluntária para escalas.
begin;
create table if not exists public.ibnm_grupo_estudos (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.ibnm_grupos(id) on delete cascade,
  titulo text not null check(length(trim(titulo)) between 1 and 150),
  data date not null, referencia text not null default '',
  roteiro text not null default '', perguntas text not null default '',
  curso_id uuid references public.ibnm_cursos(id) on delete set null,
  aula_id uuid references public.ibnm_aulas(id) on delete set null,
  publicado boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists ibnm_grupo_estudos_data on public.ibnm_grupo_estudos(grupo_id,data);
create or replace function public.ibnm_estudo_gerir(p_grupo uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select auth.uid() is not null and (public.ibnm_lidera(p_grupo) or public.ibnm_tem_secao('area:grupos'));
$$;
create or replace function public.ibnm_estudo_membro(p_grupo uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.ibnm_grupo_membros where grupo_id=p_grupo and user_id=auth.uid());
$$;
revoke all on function public.ibnm_estudo_gerir(uuid), public.ibnm_estudo_membro(uuid) from public,anon;
grant execute on function public.ibnm_estudo_gerir(uuid), public.ibnm_estudo_membro(uuid) to authenticated;
alter table public.ibnm_grupo_estudos enable row level security;
grant select,insert,update,delete on public.ibnm_grupo_estudos to authenticated;
drop policy if exists ibnm_estudo_ler on public.ibnm_grupo_estudos;
create policy ibnm_estudo_ler on public.ibnm_grupo_estudos for select to authenticated
using(public.ibnm_estudo_gerir(grupo_id) or (publicado and public.ibnm_estudo_membro(grupo_id)));
drop policy if exists ibnm_estudo_gerir on public.ibnm_grupo_estudos;
create policy ibnm_estudo_gerir on public.ibnm_grupo_estudos for all to authenticated
using(public.ibnm_estudo_gerir(grupo_id)) with check(public.ibnm_estudo_gerir(grupo_id));
create or replace function public.ibnm_estudo_validar_aula()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if new.aula_id is not null and not exists(select 1 from public.ibnm_aulas where id=new.aula_id and curso_id=new.curso_id and publicado) then
    raise exception 'Escolha uma aula publicada do curso selecionado';
  end if;
  if new.curso_id is not null and not exists(select 1 from public.ibnm_cursos where id=new.curso_id and ativo) then
    raise exception 'Curso indisponível';
  end if;
  return new;
end $$;
revoke all on function public.ibnm_estudo_validar_aula() from public,anon,authenticated;
drop trigger if exists ibnm_estudo_validar_aula on public.ibnm_grupo_estudos;
create trigger ibnm_estudo_validar_aula before insert or update of curso_id,aula_id on public.ibnm_grupo_estudos
for each row execute function public.ibnm_estudo_validar_aula();
drop trigger if exists ibnm_auditar on public.ibnm_grupo_estudos;
create trigger ibnm_auditar after insert or update or delete on public.ibnm_grupo_estudos
for each row execute function public.ibnm_auditar_alteracao();

create table if not exists public.ibnm_estudos_concluidos (
  estudo_id uuid not null references public.ibnm_grupo_estudos(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  em timestamptz not null default now(), primary key(estudo_id,user_id)
);
alter table public.ibnm_estudos_concluidos enable row level security;
grant select,insert,delete on public.ibnm_estudos_concluidos to authenticated;
drop policy if exists ibnm_estudos_concluidos_proprios on public.ibnm_estudos_concluidos;
create policy ibnm_estudos_concluidos_proprios on public.ibnm_estudos_concluidos for all to authenticated
using(user_id=auth.uid()) with check(user_id=auth.uid() and exists(
  select 1 from public.ibnm_grupo_estudos e where e.id=estudo_id and e.publicado and public.ibnm_estudo_membro(e.grupo_id)));

alter table public.ibnm_escalas add column if not exists duracao_min integer check(duracao_min between 1 and 1440);
create table if not exists public.ibnm_disponibilidades (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dias jsonb not null default '[]', bloqueios date[] not null default '{}',
  atualizado_em timestamptz not null default now()
);
alter table public.ibnm_disponibilidades enable row level security;
revoke all on public.ibnm_disponibilidades from anon,authenticated;
grant select on public.ibnm_disponibilidades to authenticated;
drop policy if exists ibnm_disponibilidade_propria on public.ibnm_disponibilidades;
create policy ibnm_disponibilidade_propria on public.ibnm_disponibilidades for select to authenticated using(user_id=auth.uid());

create or replace function public.ibnm_salvar_disponibilidade(p_dias jsonb,p_bloqueios date[])
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare d jsonb; vistos integer[] := '{}'; n integer;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta' using errcode='42501'; end if;
  if jsonb_typeof(p_dias) is distinct from 'array' or jsonb_array_length(p_dias)>7
    or coalesce(cardinality(p_bloqueios),0)>120 then raise exception 'Disponibilidade inválida'; end if;
  for d in select value from jsonb_array_elements(p_dias) loop
    if coalesce(d->>'dia','') !~ '^[0-6]$' or coalesce(d->>'inicio','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      or coalesce(d->>'fim','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Horário inválido'; end if;
    n:=(d->>'dia')::integer;
    if n=any(vistos) or d->>'inicio'>=d->>'fim' then raise exception 'Dia repetido ou intervalo inválido'; end if;
    vistos:=array_append(vistos,n);
  end loop;
  insert into public.ibnm_disponibilidades(user_id,dias,bloqueios) values(auth.uid(),p_dias,coalesce(p_bloqueios,'{}'))
  on conflict(user_id) do update set dias=excluded.dias,bloqueios=excluded.bloqueios,atualizado_em=now();
end $$;
create or replace function public.ibnm_gerir_escala(p_escala uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select auth.uid() is not null and exists(select 1 from public.ibnm_escalas e where e.id=p_escala
    and (public.ibnm_tem_secao('area:escalas') or public.ibnm_lidera(e.grupo_id)));
$$;
create or replace function public.ibnm_escala_candidatos(p_escala uuid,p_busca text)
returns table(id uuid,nome text,ministerio text,disponibilidade text,outra_no_dia boolean,sobreposicao boolean)
language plpgsql stable security definer set search_path=public,pg_temp as $$
declare e public.ibnm_escalas; inicio timestamp; fim timestamp;
begin
  if not public.ibnm_gerir_escala(p_escala) then raise exception 'Acesso restrito' using errcode='42501'; end if;
  select * into e from public.ibnm_escalas where ibnm_escalas.id=p_escala;
  inicio:=case when e.hora is not null then e.data+e.hora end;
  fim:=inicio+make_interval(mins=>coalesce(e.duracao_min,0));
  return query
  select p.id,p.nome,p.ministerio,
    case when d.user_id is null then 'nao_informada'
      when e.data=any(d.bloqueios) then 'bloqueada'
      when jsonb_array_length(d.dias)=0 then 'nao_informada'
      when exists(select 1 from jsonb_array_elements(d.dias) x where (x->>'dia')::int=extract(dow from e.data)::int
        and (e.hora is null or (e.hora >= (x->>'inicio')::time and e.hora < (x->>'fim')::time
          and (e.duracao_min is null or e.hora + make_interval(mins=>e.duracao_min) <= (x->>'fim')::time
            and e.hora + make_interval(mins=>e.duracao_min) >= e.hora)))) then 'disponivel'
      else 'fora_horario' end,
    exists(select 1 from public.ibnm_escala_pessoas ep join public.ibnm_escalas o on o.id=ep.escala_id
      where ep.user_id=p.id and o.id<>e.id and o.data=e.data),
    case when inicio is null or e.duracao_min is null then null else exists(
      select 1 from public.ibnm_escala_pessoas ep join public.ibnm_escalas o on o.id=ep.escala_id
      where ep.user_id=p.id and o.id<>e.id and o.hora is not null and o.duracao_min is not null
        and o.data between e.data-1 and e.data+1
        and o.data+o.hora < fim and o.data+o.hora+make_interval(mins=>o.duracao_min)>inicio) end
  from public.ibnm_perfis p left join public.ibnm_disponibilidades d on d.user_id=p.id
  where length(trim(p_busca))>=2 and position(lower(trim(p_busca)) in lower(p.nome))>0
    and not exists(select 1 from public.ibnm_escala_pessoas ep where ep.escala_id=e.id and ep.user_id=p.id)
  order by p.nome limit 25;
end $$;
revoke all on function public.ibnm_salvar_disponibilidade(jsonb,date[]),public.ibnm_gerir_escala(uuid),
  public.ibnm_escala_candidatos(uuid,text) from public,anon;
grant execute on function public.ibnm_salvar_disponibilidade(jsonb,date[]),public.ibnm_gerir_escala(uuid),
  public.ibnm_escala_candidatos(uuid,text) to authenticated;

-- A confirmação pessoal só pode alterar os dois campos de resposta.
create or replace function public.ibnm_proteger_resposta_escala()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is null or public.ibnm_gerir_escala(old.escala_id) then return new; end if;
  if old.user_id is distinct from auth.uid() or
    (to_jsonb(new)-'confirmado'-'pediu_troca') is distinct from (to_jsonb(old)-'confirmado'-'pediu_troca') then
    raise exception 'Só é possível responder à própria escala' using errcode='42501';
  end if;
  return new;
end $$;
revoke all on function public.ibnm_proteger_resposta_escala() from public,anon,authenticated;
drop trigger if exists ibnm_proteger_resposta_escala on public.ibnm_escala_pessoas;
create trigger ibnm_proteger_resposta_escala before update on public.ibnm_escala_pessoas
for each row execute function public.ibnm_proteger_resposta_escala();
drop policy if exists ibnm_escala_pessoas_ler on public.ibnm_escala_pessoas;
create policy ibnm_escala_pessoas_ler on public.ibnm_escala_pessoas for select to authenticated using(
  user_id=auth.uid() or public.ibnm_gerir_escala(escala_id) or exists(
    select 1 from public.ibnm_escalas e where e.id=escala_id and e.publicado));
commit;
