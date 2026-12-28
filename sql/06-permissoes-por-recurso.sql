-- IBNM — administração principal e permissões por recurso.
-- Execute depois de 01 a 05. Não altera tabelas do MM IBNM.
-- A primeira conta administrativa existente por data torna-se a principal.
begin;

-- Instalações anteriores restringiam as chaves e os tipos aos setores antigos.
alter table public.ibnm_secoes drop constraint if exists ibnm_secoes_chave_check;
alter table public.ibnm_secoes add constraint ibnm_secoes_chave_check
  check (chave ~ '^[a-z0-9][a-z0-9-]{1,39}$' or chave ~ '^area:[a-z0-9][a-z0-9-]{1,39}$');
alter table public.ibnm_secoes drop constraint if exists ibnm_secoes_tipo_check;
alter table public.ibnm_secoes add constraint ibnm_secoes_tipo_check
  check (tipo in ('painel','ebd','livre','recurso'));

create table if not exists public.ibnm_administracao_principal (
  unico boolean primary key default true check (unico),
  user_id uuid not null references public.ibnm_perfis(id) on delete restrict
);
alter table public.ibnm_administracao_principal enable row level security;
revoke all on public.ibnm_administracao_principal from anon, authenticated;

insert into public.ibnm_administracao_principal (unico, user_id)
select true, id from public.ibnm_perfis where is_adm
order by criado_em nulls last, id limit 1
on conflict (unico) do nothing;

create or replace function public.ibnm_e_principal()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.ibnm_administracao_principal where user_id = auth.uid());
$$;
revoke all on function public.ibnm_e_principal() from public, anon;
grant execute on function public.ibnm_e_principal() to authenticated;

-- Protege tanto a criação de perfis quanto a alteração do papel global.
create or replace function public.ibnm_perfil_bootstrap()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform pg_advisory_xact_lock(724198301);
  if not exists (select 1 from public.ibnm_perfis) then
    new.is_adm := true;
  elsif not public.ibnm_e_principal() then
    new.is_adm := false;
  end if;
  new.atualizado_em := now();
  return new;
end;
$$;
create or replace function public.ibnm_protege_adm()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.is_adm is distinct from old.is_adm and not public.ibnm_e_principal() then
    new.is_adm := old.is_adm;
  end if;
  if old.is_adm and not new.is_adm and exists (
    select 1 from public.ibnm_administracao_principal where user_id = old.id
  ) then
    new.is_adm := true;
  end if;
  new.atualizado_em := now();
  return new;
end;
$$;
create or replace function public.ibnm_definir_primeiro_principal()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.is_adm then
    insert into public.ibnm_administracao_principal (unico, user_id) values (true, new.id)
    on conflict (unico) do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists ibnm_primeiro_principal on public.ibnm_perfis;
create trigger ibnm_primeiro_principal after insert on public.ibnm_perfis
for each row execute function public.ibnm_definir_primeiro_principal();

-- Somente a conta principal pode distribuir acessos.
drop policy if exists ibnm_secao_adms_adm on public.ibnm_secao_adms;
create policy ibnm_secao_adms_adm on public.ibnm_secao_adms for all to authenticated
using (public.ibnm_e_principal()) with check (public.ibnm_e_principal());
drop policy if exists ibnm_secoes_adm on public.ibnm_secoes;
create policy ibnm_secoes_adm on public.ibnm_secoes for all to authenticated
using (public.ibnm_e_principal()) with check (public.ibnm_e_principal());

-- Catálogo granular. Os acessos antigos por setor continuam válidos até serem revogados.
insert into public.ibnm_secoes (chave, nome, icone, descricao, tipo, ordem)
select 'area:' || x.chave, x.nome, '', x.descricao, 'recurso', x.ordem
from (values
  ('devocionais','Devocionais','Publicações diárias',101),
  ('palavras','Palavra pastoral','Textos pastorais',102),
  ('avisos','Avisos','Comunicados',103),
  ('eventos','Agenda semanal e eventos','Cultos e programações',104),
  ('sermoes','Mídia e mensagens','Sermões e gravações',105),
  ('cursos','Cursos e aulas','Trilhas de estudo',106),
  ('cuidado-respostas','Cuidado pastoral','Respostas de cuidado',201),
  ('agendamentos','Conversas pastorais','Pedidos de conversa',202),
  ('voluntarios','Voluntariado','Interesses de serviço',203),
  ('testemunhos','Testemunhos','Moderação de testemunhos',301),
  ('oracoes','Pedidos de oração','Moderação de pedidos',302),
  ('enquetes','Enquetes','Consultas da igreja',303),
  ('grupos','Grupos','Grupos e participantes',304),
  ('albuns','Galeria','Álbuns e fotos',305),
  ('escalas','Escalas','Equipes e escalas',401),
  ('louvor','Repertório','Biblioteca de músicas',402),
  ('setlists','Setlists','Sequências de músicas',403),
  ('pessoas','Visitantes','Acompanhamento de visitantes',501),
  ('membros','Cadastro de membros','Dados cadastrais',502),
  ('inscricoes','Inscrições','Inscrições em eventos',503),
  ('checkin','Presenças','Códigos e registros',504),
  ('ofertas','Ofertas','Confirmações de ofertas',601),
  ('campanhas','Campanhas','Campanhas financeiras',602),
  ('transparencia','Transparência','Prestação de contas',603),
  ('radio-musicas','Rádio · músicas','Biblioteca de áudio',701),
  ('radio-playlists','Rádio · playlists','Listas de reprodução',702),
  ('radio-grade','Rádio · programação','Grade de programas',703),
  ('radio-pedidos','Rádio · pedidos','Pedidos dos ouvintes',704)
) as x(chave,nome,descricao,ordem)
on conflict (chave) do nothing;

-- Políticas adicionais, limitadas às tabelas e operações de cada recurso.
-- O acesso amplo legado continua funcionando enquanto estiver concedido.
do $$
declare r record; op text; nome text; teste text;
begin
  for r in select * from (values
    ('devocionais','ibnm_devocionais','all'), ('palavras','ibnm_palavras','all'),
    ('avisos','ibnm_avisos','all'), ('eventos','ibnm_eventos','all'),
    ('sermoes','ibnm_sermoes','all'), ('cursos','ibnm_cursos','all'),
    ('cursos','ibnm_aulas','all'),
    ('cuidado-respostas','ibnm_cuidado','select,update,delete'),
    ('agendamentos','ibnm_agendamentos','select,update,delete'),
    ('voluntarios','ibnm_voluntarios','select,update,delete'),
    ('testemunhos','ibnm_testemunhos','select,update,delete'),
    ('oracoes','ibnm_oracoes','select,update,delete'),
    ('enquetes','ibnm_enquetes','all'), ('enquetes','ibnm_enquete_votos','select'),
    ('grupos','ibnm_grupos','all'), ('grupos','ibnm_grupo_membros','all'),
    ('grupos','ibnm_grupo_posts','select,update,delete'),
    ('albuns','ibnm_albuns','all'), ('albuns','ibnm_fotos','all'),
    ('escalas','ibnm_escalas','all'), ('escalas','ibnm_escala_pessoas','all'),
    ('louvor','ibnm_louvor','all'), ('setlists','ibnm_setlists','all'),
    ('pessoas','ibnm_pessoas','all'), ('membros','ibnm_perfis','select,update'),
    ('inscricoes','ibnm_inscricoes','select,update,delete'),
    ('checkin','ibnm_checkin_codigos','all'), ('checkin','ibnm_presencas','select,update,delete'),
    ('ofertas','ibnm_ofertas','select,update'), ('campanhas','ibnm_campanhas','all'),
    ('transparencia','ibnm_transparencia','all'),
    ('radio-musicas','ibnm_radio_musicas','all'),
    ('radio-playlists','ibnm_radio_playlists','all'),
    ('radio-playlists','ibnm_radio_playlist_itens','all'),
    ('radio-grade','ibnm_radio_grade','all'),
    ('radio-pedidos','ibnm_radio_pedidos','select,update,delete')
  ) as x(area, tabela, operacoes)
  loop
    teste := format('public.ibnm_tem_secao(%L)', 'area:' || r.area);
    foreach op in array string_to_array(r.operacoes, ',') loop
      nome := 'ibnm_area_' || replace(r.area, '-', '_') || '_' || op;
      execute format('drop policy if exists %I on public.%I', nome, r.tabela);
      if op = 'all' then
        execute format('create policy %I on public.%I for all to authenticated using (%s) with check (%s)', nome, r.tabela, teste, teste);
      elsif op = 'update' then
        execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)', nome, r.tabela, teste, teste);
      else
        execute format('create policy %I on public.%I for %s to authenticated using (%s)', nome, r.tabela, op, teste);
      end if;
    end loop;
  end loop;
end $$;

-- Papéis de liderança também dão acesso a escalas do grupo. Protege sua
-- atribuição para que a gestão de grupos não conceda esse acesso indiretamente.
create or replace function public.ibnm_proteger_lider_grupo()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    if new.lider_id is not null and not public.ibnm_tem_secao('ministerios') then
      raise exception 'Sem permissão para definir liderança' using errcode = '42501';
    end if;
  elsif new.lider_id is distinct from old.lider_id and not public.ibnm_lidera(old.id) then
    raise exception 'Sem permissão para alterar liderança' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists ibnm_proteger_lider_grupo on public.ibnm_grupos;
create trigger ibnm_proteger_lider_grupo before insert or update on public.ibnm_grupos
for each row execute function public.ibnm_proteger_lider_grupo();

create or replace function public.ibnm_proteger_papel_grupo()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then return new; end if;
  if new.papel in ('lider', 'auxiliar') and not public.ibnm_lidera(new.grupo_id) then
    raise exception 'Sem permissão para atribuir liderança' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists ibnm_proteger_papel_grupo on public.ibnm_grupo_membros;
create trigger ibnm_proteger_papel_grupo before insert or update on public.ibnm_grupo_membros
for each row execute function public.ibnm_proteger_papel_grupo();

-- Uploads limitados às pastas do recurso concedido.
create or replace function public.ibnm_pode_arquivo(p_nome text, p_bucket text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when p_bucket = 'igreja-publico' then case split_part(p_nome, '/', 1)
      when 'avisos' then public.ibnm_tem_secao('area:avisos')
      when 'eventos' then public.ibnm_tem_secao('area:eventos')
      when 'sermoes' then public.ibnm_tem_secao('area:sermoes')
      when 'cursos' then public.ibnm_tem_secao('area:cursos')
      when 'palavras' then public.ibnm_tem_secao('area:palavras')
      when 'albuns' then public.ibnm_tem_secao('area:albuns')
      when 'grupos' then public.ibnm_tem_secao('area:grupos')
      when 'campanhas' then public.ibnm_tem_secao('area:campanhas')
      when 'transparencia' then public.ibnm_tem_secao('area:transparencia')
      else false end
    when p_bucket = 'radio' then public.ibnm_tem_secao('area:radio-musicas')
    else false end;
$$;
drop policy if exists ibnm_area_arquivo_enviar on storage.objects;
create policy ibnm_area_arquivo_enviar on storage.objects for insert to authenticated
with check (public.ibnm_pode_arquivo(name, bucket_id));
drop policy if exists ibnm_area_arquivo_trocar on storage.objects;
create policy ibnm_area_arquivo_trocar on storage.objects for update to authenticated
using (public.ibnm_pode_arquivo(name, bucket_id))
with check (public.ibnm_pode_arquivo(name, bucket_id));

-- Atualização atômica dos acessos de uma pessoa. Preserva as áreas legadas
-- quando enviadas pela interface e permite revogá-las explicitamente.
create or replace function public.ibnm_salvar_acessos(p_user_id uuid, p_chaves text[])
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.ibnm_e_principal() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  if not exists (select 1 from public.ibnm_perfis where id = p_user_id) then
    raise exception 'Pessoa não encontrada';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_chaves, '{}')) as k
    where not exists (select 1 from public.ibnm_secoes s where s.chave = k and s.ativo)
  ) then raise exception 'Área inválida'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  delete from public.ibnm_secao_adms where user_id = p_user_id;
  insert into public.ibnm_secao_adms (secao_id, user_id, concedido_por)
    select id, p_user_id, auth.uid() from public.ibnm_secoes
    where chave = any(coalesce(p_chaves, '{}')) and ativo;
end;
$$;
revoke all on function public.ibnm_salvar_acessos(uuid, text[]) from public, anon;
grant execute on function public.ibnm_salvar_acessos(uuid, text[]) to authenticated;
commit;
