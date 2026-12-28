-- Execute após 06. Configurações da rádio e da igreja sem sobrescrever uma à outra.
begin;
insert into public.ibnm_secoes (chave,nome,icone,descricao,tipo,ordem)
values ('area:radio-config','Rádio · configurações','','Identidade, transmissão e playlist padrão','recurso',705)
on conflict (chave) do nothing;

create or replace function public.ibnm_salvar_config_radio(p_radio jsonb)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_modo text; v_url text; v_playlist text;
begin
  if not public.ibnm_tem_secao('area:radio-config') then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  if p_radio is null or jsonb_typeof(p_radio) <> 'object' then raise exception 'Configuração inválida'; end if;
  if exists (select 1 from jsonb_object_keys(p_radio) k where k not in
    ('ativa','modo','ao_vivo','nome','slogan','url','capa','mensagem','fuso','playlist_padrao')) then
    raise exception 'Campo inválido';
  end if;
  if jsonb_typeof(p_radio->'ativa') is distinct from 'boolean' then raise exception 'Estado inválido'; end if;
  if exists (select 1 from jsonb_each(p_radio) e where
    (e.key in ('ativa','ao_vivo') and jsonb_typeof(e.value) <> 'boolean') or
    (e.key not in ('ativa','ao_vivo') and jsonb_typeof(e.value) <> 'string') or
    length(e.value #>> '{}') > 2000) then raise exception 'Valor inválido'; end if;
  v_modo := coalesce(p_radio->>'modo','playlist');
  if v_modo not in ('playlist','stream') then raise exception 'Modo inválido'; end if;
  v_url := coalesce(p_radio->>'url','');
  if (v_url <> '' and v_url !~ '^https://[^[:space:]]+$') or
     (coalesce(p_radio->>'capa','') <> '' and (p_radio->>'capa') !~ '^https://[^[:space:]]+$') then
    raise exception 'Use endereços HTTPS';
  end if;
  if v_modo = 'stream' and v_url = '' and (p_radio->>'ativa')::boolean then
    raise exception 'Informe a URL do stream';
  end if;
  v_playlist := coalesce(p_radio->>'playlist_padrao','');
  if v_playlist <> '' and not exists (select 1 from public.ibnm_radio_playlists where id::text = v_playlist and ativa) then
    raise exception 'Playlist padrão inválida ou inativa';
  end if;
  if not exists (select 1 from pg_timezone_names where name = coalesce(nullif(p_radio->>'fuso',''),'America/Fortaleza')) then
    raise exception 'Fuso horário inválido';
  end if;
  update public.ibnm_config set valor = jsonb_set(coalesce(valor,'{}'::jsonb), '{radio}',
    p_radio || jsonb_build_object('modo',v_modo,'ao_vivo',v_modo='stream'), true), atualizado_em = now()
    where chave = 'igreja';
  if not found then raise exception 'Configuração da igreja não encontrada'; end if;
end;
$$;
revoke all on function public.ibnm_salvar_config_radio(jsonb) from public, anon;
grant execute on function public.ibnm_salvar_config_radio(jsonb) to authenticated;

create or replace function public.ibnm_salvar_config_igreja(p_config jsonb)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.ibnm_is_adm() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  if p_config is null or jsonb_typeof(p_config) <> 'object' then raise exception 'Configuração inválida'; end if;
  update public.ibnm_config set valor = coalesce(valor,'{}'::jsonb) || (p_config - 'radio'), atualizado_em = now()
    where chave = 'igreja';
  if not found then raise exception 'Configuração da igreja não encontrada'; end if;
end;
$$;
revoke all on function public.ibnm_salvar_config_igreja(jsonb) from public, anon;
grant execute on function public.ibnm_salvar_config_igreja(jsonb) to authenticated;
-- Capas da rádio podem ser enviadas por quem administra suas configurações.
drop policy if exists ibnm_radio_config_capa_insert on storage.objects;
create policy ibnm_radio_config_capa_insert on storage.objects for insert to authenticated
with check (bucket_id = 'radio' and name like 'capas/%' and public.ibnm_tem_secao('area:radio-config'));
drop policy if exists ibnm_radio_config_capa_update on storage.objects;
create policy ibnm_radio_config_capa_update on storage.objects for update to authenticated
using (bucket_id = 'radio' and name like 'capas/%' and public.ibnm_tem_secao('area:radio-config'))
with check (bucket_id = 'radio' and name like 'capas/%' and public.ibnm_tem_secao('area:radio-config'));
commit;
