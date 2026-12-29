-- Perguntas anônimas para a comunidade e consentimento de contato na recepção.
begin;
alter table public.ibnm_pessoas add column if not exists consentimento_contato boolean not null default false;
insert into public.ibnm_secoes(chave,nome,icone,descricao,tipo,ordem)
values('area:perguntas','Perguntas para estudos','','Moderação de perguntas anônimas','recurso',108)
on conflict(chave) do nothing;
create table if not exists public.ibnm_perguntas (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid references public.ibnm_eventos(id) on delete set null,
  autor uuid references auth.users(id) on delete set null,
  texto text not null check(length(trim(texto)) between 10 and 1000),
  status text not null default 'pendente' check(status in ('pendente','publicada','recusada')),
  resposta text not null default '' check(length(resposta)<=3000),
  criado_em timestamptz not null default now()
);
create index if not exists ibnm_perguntas_status on public.ibnm_perguntas(status,criado_em desc);
alter table public.ibnm_perguntas enable row level security;
revoke all on public.ibnm_perguntas from anon,authenticated;
-- Nem a fila de moderação expõe o identificador de quem enviou.
create or replace function public.ibnm_enviar_pergunta(p_texto text,p_evento uuid default null)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 5317));
  if (select count(*) from public.ibnm_perguntas where autor=auth.uid() and criado_em>now()-interval '10 minutes')>=3 then
    raise exception 'Aguarde alguns minutos antes de enviar outra pergunta';
  end if;
  if p_evento is not null and not exists(select 1 from public.ibnm_eventos where id=p_evento and publicado) then
    raise exception 'Evento indisponível';
  end if;
  insert into public.ibnm_perguntas(autor,evento_id,texto) values(auth.uid(),p_evento,trim(p_texto));
end $$;
create or replace function public.ibnm_perguntas_publicadas(p_evento uuid default null)
returns table(id uuid,texto text,resposta text,criado_em timestamptz,evento_id uuid)
language sql stable security definer set search_path=public,pg_temp as $$
  select q.id,q.texto,q.resposta,q.criado_em,q.evento_id from public.ibnm_perguntas q
  where q.status='publicada' and (p_evento is null or q.evento_id=p_evento)
  order by q.criado_em desc limit 100;
$$;
create or replace function public.ibnm_perguntas_fila()
returns table(id uuid,texto text,resposta text,status text,criado_em timestamptz,evento_id uuid)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.ibnm_tem_secao('area:perguntas') then raise exception 'Acesso restrito' using errcode='42501'; end if;
  return query select q.id,q.texto,q.resposta,q.status,q.criado_em,q.evento_id from public.ibnm_perguntas q order by q.criado_em desc limit 200;
end $$;
create or replace function public.ibnm_moderar_pergunta(p_id uuid,p_status text,p_resposta text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not public.ibnm_tem_secao('area:perguntas') then raise exception 'Acesso restrito' using errcode='42501'; end if;
  if p_status not in ('pendente','publicada','recusada') then raise exception 'Status inválido'; end if;
  update public.ibnm_perguntas set status=p_status,resposta=coalesce(p_resposta,'') where id=p_id;
  if not found then raise exception 'Pergunta não encontrada'; end if;
end $$;
revoke all on function public.ibnm_enviar_pergunta(text,uuid),public.ibnm_perguntas_publicadas(uuid),
  public.ibnm_perguntas_fila(),public.ibnm_moderar_pergunta(uuid,text,text) from public,anon,authenticated;
grant execute on function public.ibnm_enviar_pergunta(text,uuid),public.ibnm_perguntas_fila(),
  public.ibnm_moderar_pergunta(uuid,text,text) to authenticated;
grant execute on function public.ibnm_perguntas_publicadas(uuid) to anon,authenticated;
select cron.schedule('ibnm-perguntas-privacidade','17 5 * * *',$$update public.ibnm_perguntas set autor=null where autor is not null and criado_em<now()-interval '30 days'$$);
commit;
