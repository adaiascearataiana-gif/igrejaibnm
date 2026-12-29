-- Oportunidades de serviço com inscrições individuais e aprovação por vaga.
begin;
create table if not exists public.ibnm_oportunidades (
  id uuid primary key default gen_random_uuid(), titulo text not null,
  setor text not null default '', descricao text not null default '',
  inicio timestamptz not null, local text not null default '',
  vagas integer not null default 1 check(vagas>0 and vagas<=1000),
  aberta boolean not null default false, criado_em timestamptz not null default now()
);
create table if not exists public.ibnm_candidaturas (
  id uuid primary key default gen_random_uuid(),
  oportunidade_id uuid not null references public.ibnm_oportunidades(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pendente' check(status in ('pendente','aprovada','recusada','cancelada')),
  criado_em timestamptz not null default now(), unique(oportunidade_id,user_id)
);
create index if not exists ibnm_candidaturas_user on public.ibnm_candidaturas(user_id);
alter table public.ibnm_oportunidades enable row level security;
alter table public.ibnm_candidaturas enable row level security;
revoke all on public.ibnm_oportunidades,public.ibnm_candidaturas from anon,authenticated;
grant select on public.ibnm_oportunidades to anon,authenticated;
grant insert,update,delete on public.ibnm_oportunidades to authenticated;
grant select on public.ibnm_candidaturas to authenticated;
create or replace function public.ibnm_gerencia_voluntariado()
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select public.ibnm_tem_secao('area:voluntarios') or public.ibnm_tem_secao('cuidado');
$$;
revoke all on function public.ibnm_gerencia_voluntariado() from public;
grant execute on function public.ibnm_gerencia_voluntariado() to anon,authenticated;
drop policy if exists ibnm_oportunidades_ler on public.ibnm_oportunidades;
create policy ibnm_oportunidades_ler on public.ibnm_oportunidades for select to anon,authenticated
using ((aberta and inicio>now()) or public.ibnm_gerencia_voluntariado());
drop policy if exists ibnm_oportunidades_gerir on public.ibnm_oportunidades;
create policy ibnm_oportunidades_gerir on public.ibnm_oportunidades for all to authenticated
using(public.ibnm_gerencia_voluntariado()) with check(public.ibnm_gerencia_voluntariado());
drop policy if exists ibnm_candidaturas_ler on public.ibnm_candidaturas;
create policy ibnm_candidaturas_ler on public.ibnm_candidaturas for select to authenticated
using(user_id=auth.uid() or public.ibnm_gerencia_voluntariado());

create or replace function public.ibnm_candidatar(p_oportunidade uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare o public.ibnm_oportunidades;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  select * into o from public.ibnm_oportunidades where id=p_oportunidade for update;
  if not found or not o.aberta or o.inicio<=now() then raise exception 'Oportunidade encerrada'; end if;
  if (select count(*) from public.ibnm_candidaturas where oportunidade_id=o.id and status='aprovada')>=o.vagas then
    raise exception 'Vagas preenchidas';
  end if;
  insert into public.ibnm_candidaturas(oportunidade_id,user_id) values(o.id,auth.uid())
  on conflict(oportunidade_id,user_id) do update set status='pendente',criado_em=now()
  where ibnm_candidaturas.status='cancelada';
  if not found then raise exception 'Inscrição já registrada'; end if;
end $$;
create or replace function public.ibnm_cancelar_candidatura(p_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare o uuid;
begin
  select oportunidade_id into o from public.ibnm_candidaturas where id=p_id and user_id=auth.uid();
  if o is null then raise exception 'Acesso restrito' using errcode='42501'; end if;
  perform 1 from public.ibnm_oportunidades where id=o for update;
  update public.ibnm_candidaturas set status='cancelada' where id=p_id and user_id=auth.uid() and status in ('pendente','aprovada');
end $$;
create or replace function public.ibnm_revisar_candidatura(p_id uuid,p_aprovar boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare o uuid; limite integer; atual text; titulo_o text; aberto boolean; inicio_o timestamptz; u uuid;
begin
  if not public.ibnm_gerencia_voluntariado() then raise exception 'Acesso restrito' using errcode='42501'; end if;
  select oportunidade_id into o from public.ibnm_candidaturas where id=p_id;
  select vagas,titulo,aberta,inicio into limite,titulo_o,aberto,inicio_o from public.ibnm_oportunidades where id=o for update;
  select status,user_id into atual,u from public.ibnm_candidaturas where id=p_id for update;
  if atual is distinct from 'pendente' then raise exception 'Inscrição não está pendente'; end if;
  if p_aprovar and (not aberto or inicio_o<=now() or (select count(*) from public.ibnm_candidaturas where oportunidade_id=o and status='aprovada')>=limite) then
    raise exception 'Oportunidade encerrada ou sem vagas';
  end if;
  update public.ibnm_candidaturas set status=case when p_aprovar then 'aprovada' else 'recusada' end where id=p_id;
  insert into public.ibnm_caixa(user_id,titulo,corpo,link,icone)
  values(u,case when p_aprovar then 'Inscrição aprovada' else 'Inscrição não aprovada' end,titulo_o,'/voluntariado','🙌');
end $$;
create or replace function public.ibnm_candidaturas_lista(p_oportunidade uuid)
returns table(id uuid,nome text,status text,criado_em timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.ibnm_gerencia_voluntariado() then raise exception 'Acesso restrito' using errcode='42501'; end if;
  return query select c.id,coalesce(p.nome,'Conta'),c.status,c.criado_em from public.ibnm_candidaturas c
    left join public.ibnm_perfis p on p.id=c.user_id where c.oportunidade_id=p_oportunidade order by c.criado_em;
end $$;
revoke all on function public.ibnm_candidatar(uuid),public.ibnm_cancelar_candidatura(uuid),public.ibnm_revisar_candidatura(uuid,boolean),public.ibnm_candidaturas_lista(uuid) from public,anon;
grant execute on function public.ibnm_candidatar(uuid),public.ibnm_cancelar_candidatura(uuid),public.ibnm_revisar_candidatura(uuid,boolean),public.ibnm_candidaturas_lista(uuid) to authenticated;
drop trigger if exists ibnm_auditar on public.ibnm_oportunidades;
create trigger ibnm_auditar after insert or update or delete on public.ibnm_oportunidades for each row execute function public.ibnm_auditar_alteracao();
create or replace function public.ibnm_vagas_ocupadas(p_ids uuid[])
returns table(id uuid,total bigint) language sql stable security definer set search_path=public,pg_temp as $$
  select o.id,count(c.id) from public.ibnm_oportunidades o
  left join public.ibnm_candidaturas c on c.oportunidade_id=o.id and c.status='aprovada'
  where o.id=any(p_ids) and ((o.aberta and o.inicio>now()) or public.ibnm_gerencia_voluntariado())
  group by o.id;
$$;
revoke all on function public.ibnm_vagas_ocupadas(uuid[]) from public;
grant execute on function public.ibnm_vagas_ocupadas(uuid[]) to anon,authenticated;
create or replace function public.ibnm_limitar_vagas()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if new.vagas < (select count(*) from public.ibnm_candidaturas where oportunidade_id=new.id and status='aprovada') then
    raise exception 'Há mais inscrições aprovadas que vagas';
  end if;
  return new;
end $$;
revoke all on function public.ibnm_limitar_vagas() from public,anon,authenticated;
drop trigger if exists ibnm_limitar_vagas on public.ibnm_oportunidades;
create trigger ibnm_limitar_vagas before update of vagas on public.ibnm_oportunidades
for each row execute function public.ibnm_limitar_vagas();
commit;
