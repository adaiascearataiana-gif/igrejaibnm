-- Avisos internos ao publicar ou alterar uma escala atribuída.
begin;
create table if not exists public.ibnm_escala_avisos (
  escala_id uuid not null references public.ibnm_escalas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  assinatura text not null, criado_em timestamptz not null default now(),
  primary key(escala_id,user_id,assinatura)
);
alter table public.ibnm_escala_avisos enable row level security;
revoke all on public.ibnm_escala_avisos from anon,authenticated;
create or replace function public.ibnm_avisar_escala(p_escala uuid,p_user uuid default null)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare e public.ibnm_escalas; assinatura_atual text;
begin
  select * into e from public.ibnm_escalas where id=p_escala and publicado;
  if not found then return; end if;
  assinatura_atual:=md5(concat_ws('|',e.titulo,e.data::text,coalesce(e.hora::text,''),coalesce(e.duracao_min::text,'')));
  with novos as (
    insert into public.ibnm_escala_avisos(escala_id,user_id,assinatura)
    select distinct e.id,p.user_id,assinatura_atual from public.ibnm_escala_pessoas p
    where p.escala_id=e.id and p.user_id is not null and (p_user is null or p.user_id=p_user)
    on conflict do nothing returning user_id
  )
  insert into public.ibnm_caixa(user_id,titulo,corpo,link,icone)
  select user_id,'Escala publicada ou atualizada',e.titulo||' · '||to_char(e.data,'DD/MM/YYYY')||
    case when e.hora is null then '' else ' às '||left(e.hora::text,5) end,'/escalas','🗓️' from novos;
end $$;
create or replace function public.ibnm_tg_avisar_escala()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if tg_op='INSERT' then
    if new.publicado then perform public.ibnm_avisar_escala(new.id); end if;
  elsif new.publicado and (not old.publicado or new.titulo is distinct from old.titulo
    or new.data is distinct from old.data or new.hora is distinct from old.hora or new.duracao_min is distinct from old.duracao_min) then
    perform public.ibnm_avisar_escala(new.id);
  end if;
  return new;
end $$;
create or replace function public.ibnm_tg_avisar_escala_pessoa()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if new.user_id is not null then perform public.ibnm_avisar_escala(new.escala_id,new.user_id); end if;
  return new;
end $$;
revoke all on function public.ibnm_avisar_escala(uuid,uuid),public.ibnm_tg_avisar_escala(),
  public.ibnm_tg_avisar_escala_pessoa() from public,anon,authenticated;
drop trigger if exists ibnm_avisar_escala on public.ibnm_escalas;
create trigger ibnm_avisar_escala after insert or update of publicado,titulo,data,hora,duracao_min on public.ibnm_escalas
for each row execute function public.ibnm_tg_avisar_escala();
drop trigger if exists ibnm_avisar_escala_pessoa on public.ibnm_escala_pessoas;
create trigger ibnm_avisar_escala_pessoa after insert or update of user_id,escala_id on public.ibnm_escala_pessoas
for each row execute function public.ibnm_tg_avisar_escala_pessoa();
drop trigger if exists ibnm_auditar_escala_pessoa on public.ibnm_escala_pessoas;
create trigger ibnm_auditar_escala_pessoa after insert or delete or update of user_id,escala_id,funcao on public.ibnm_escala_pessoas
for each row execute function public.ibnm_auditar_alteracao();
commit;
