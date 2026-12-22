-- ============================================================
-- Bolão Brasileirão 2027 — schema, regras de negócio e RLS
--
-- Princípios:
--  * Toda regra que decide pontos ou prazos vive AQUI, não no frontend.
--  * Participantes não têm INSERT/UPDATE direto em palpites: só pela RPC
--    save_predictions(), e um trigger barra qualquer gravação fora do prazo
--    (inclusive de admin e service_role).
--  * O relógio é clock_timestamp() do servidor. now() congela no início da
--    transação e permitiria gravar depois do apito.
--  * Funções internas ficam no schema `private`, que a API não expõe.
-- ============================================================

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ------------------------------------------------------------
-- 1) Tabelas
-- ------------------------------------------------------------

-- Usuários: conta de acesso e papel.
create table public.app_users (
  id         uuid primary key references auth.users(id) on delete restrict,
  login      text not null unique check (login = lower(login) and length(login) between 3 and 120),
  role       text not null default 'participant' check (role in ('admin','participant')),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- Participantes: quem disputa o ranking. Admin que não joga não tem linha aqui.
create table public.participants (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references public.app_users(id) on delete restrict,
  name       text not null check (length(btrim(name)) between 2 and 80),
  avatar_url text check (avatar_url ~ '^https?://' and length(avatar_url) < 1000),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.seasons (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  year              int  not null unique,
  total_rounds      int  not null default 38 check (total_rounds between 1 and 60),
  matches_per_round int  not null default 10 check (matches_per_round between 1 and 20),
  reveal_predictions boolean not null default true,
  status            text not null default 'active' check (status in ('active','finished')),
  finished_at       timestamptz
);

create table public.rounds (
  id        uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete restrict,
  number    int  not null check (number > 0),
  starts_on date,
  ends_on   date,
  -- scheduled + opens_at vencido = aberta. Não depende de cron.
  status    text not null default 'scheduled' check (status in ('scheduled','open','closed')),
  opens_at  timestamptz,
  unique (season_id, number),
  unique (id, season_id),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create table public.clubs (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  abbr       text not null unique check (abbr ~ '^[A-Z]{3}$'),
  state      text,
  color1     text not null default '#1f2937' check (color1 ~ '^#[0-9a-fA-F]{6}$'),
  color2     text not null default '#ffffff' check (color2 ~ '^#[0-9a-fA-F]{6}$'),
  pattern    text not null default 'solid' check (pattern in ('solid','stripes','hoops','half','sash')),
  crest_url  text check (crest_url ~ '^https?://' and length(crest_url) < 1000)
);

create table public.matches (
  id           uuid primary key default gen_random_uuid(),
  season_id    uuid not null,
  round_id     uuid not null,
  home_club_id uuid not null references public.clubs(id) on delete restrict,
  away_club_id uuid not null references public.clubs(id) on delete restrict,
  kickoff      timestamptz not null,
  -- false = CBF ainda não detalhou o horário. kickoff guarda então 00:00 (Brasília)
  -- do primeiro dia da janela, para o bloqueio errar sempre para o lado seguro.
  kickoff_confirmed boolean not null default true,
  venue        text,
  status       text not null default 'scheduled'
               check (status in ('scheduled','finished','postponed','suspended','cancelled')),
  force_locked boolean not null default false,
  created_at   timestamptz not null default now(),
  foreign key (round_id, season_id) references public.rounds(id, season_id) on delete restrict,
  unique (season_id, home_club_id, away_club_id),
  check (home_club_id <> away_club_id)
);
create index matches_round_idx on public.matches (round_id, kickoff);
create index matches_away_idx  on public.matches (away_club_id);
create index matches_home_idx  on public.matches (home_club_id);

create table public.predictions (
  id             uuid primary key default gen_random_uuid(),
  match_id       uuid not null references public.matches(id) on delete restrict,
  participant_id uuid not null references public.participants(id) on delete restrict,
  home_goals     int  not null check (home_goals between 0 and 20),
  away_goals     int  not null check (away_goals between 0 and 20),
  created_at     timestamptz not null default clock_timestamp(),
  updated_at     timestamptz not null default clock_timestamp(),
  unique (match_id, participant_id)
);
create index predictions_participant_idx on public.predictions (participant_id);

create table public.official_results (
  match_id    uuid primary key references public.matches(id) on delete restrict,
  home_goals  int not null check (home_goals between 0 and 30),
  away_goals  int not null check (away_goals between 0 and 30),
  confirmed   boolean not null default false,
  recorded_by uuid references public.app_users(id) on delete set null,
  updated_at  timestamptz not null default clock_timestamp()
);

-- Pontuação: derivada. Só os triggers escrevem.
create table public.scores (
  prediction_id  uuid primary key references public.predictions(id) on delete restrict,
  match_id       uuid not null references public.matches(id) on delete restrict,
  participant_id uuid not null references public.participants(id) on delete restrict,
  points         int not null check (points in (0,5,10))
);
create index scores_match_idx       on public.scores (match_id);
create index scores_participant_idx on public.scores (participant_id);

-- Classificação final consolidada.
create table public.final_standings (
  season_id      uuid not null references public.seasons(id) on delete restrict,
  participant_id uuid not null references public.participants(id) on delete restrict,
  position       int not null,
  name           text not null,
  points         int not null,
  exact_count    int not null,
  outcome_count  int not null,
  predictions_count int not null,
  primary key (season_id, participant_id)
);

-- Histórico de alterações (somente inclusão).
create table public.audit_log (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default clock_timestamp(),
  actor_id   uuid,
  table_name text not null,
  action     text not null,
  row_id     text not null,
  old_data   jsonb,
  new_data   jsonb
);
create index audit_log_table_idx on public.audit_log (table_name, id desc);
create index audit_log_row_idx   on public.audit_log (row_id);

-- ------------------------------------------------------------
-- 2) Helpers
-- ------------------------------------------------------------

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_users
                 where id = (select auth.uid()) and active and role = 'admin')
$$;

create function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_users
                 where id = (select auth.uid()) and active)
$$;

create function private.my_participant_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.participants p
  join public.app_users u on u.id = p.user_id
  where u.id = (select auth.uid()) and u.active and p.active
$$;

-- Placar exato 10; só o resultado 5; erro 0. Nunca soma.
create function private.calc_points(ph int, pa int, oh int, oa int) returns int
language sql immutable set search_path = '' as $$
  select case
    when ph = oh and pa = oa then 10
    when sign(ph - pa) = sign(oh - oa) then 5
    else 0
  end
$$;

-- Motivo do bloqueio, ou null se o jogo aceita palpite neste instante.
create function private.lock_reason(p_match uuid) returns text
language sql volatile security definer set search_path = '' as $$
  select case
    when s.status = 'finished'            then 'temporada_encerrada'
    when m.status <> 'scheduled'          then 'jogo_' || m.status
    when clock_timestamp() >= m.kickoff   then 'jogo_iniciado'
    when m.force_locked                   then 'bloqueado_admin'
    when r.status = 'closed'              then 'rodada_encerrada'
    when r.status = 'open'                then null
    when r.opens_at is not null and clock_timestamp() >= r.opens_at then null
    else 'rodada_nao_aberta'
  end
  from public.matches m
  join public.rounds r  on r.id = m.round_id
  join public.seasons s on s.id = m.season_id
  where m.id = p_match
$$;

-- Palpites alheios só aparecem depois do apito. Fechar uma rodada na mão NÃO
-- revela nada, porque ela pode ser reaberta. Jogo adiado volta a ficar oculto.
create function private.is_revealed(p_match uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.reveal_predictions
       and m.status in ('scheduled','finished','suspended')
       and clock_timestamp() >= m.kickoff
    from public.matches m join public.seasons s on s.id = m.season_id
    where m.id = p_match), false)
$$;

-- ------------------------------------------------------------
-- 3) Triggers de regra
-- ------------------------------------------------------------

create function private.guard_prediction() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_reason text;
begin
  if tg_op = 'DELETE' then
    raise exception 'Palpites não podem ser apagados' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' then
    if new.match_id <> old.match_id or new.participant_id <> old.participant_id or new.id <> old.id then
      raise exception 'Palpite não pode trocar de jogo ou de participante' using errcode = 'P0001';
    end if;
    new.created_at := old.created_at;
  end if;
  -- Serializa com alterações administrativas do mesmo jogo.
  perform 1 from public.matches where id = new.match_id for share;
  v_reason := private.lock_reason(new.match_id);
  if v_reason is not null then
    raise exception 'Palpite bloqueado: %', v_reason using errcode = 'P0001';
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;
create trigger guard_prediction before insert or update or delete on public.predictions
  for each row execute function private.guard_prediction();

create function private.guard_match() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.home_club_id, new.away_club_id) is distinct from (old.home_club_id, old.away_club_id)
     and exists (select 1 from public.predictions where match_id = new.id) then
    raise exception 'Este jogo já tem palpites: não é possível trocar os clubes' using errcode = 'P0001';
  end if;
  if new.status = 'finished' and old.status <> 'finished'
     and not exists (select 1 from public.official_results where match_id = new.id and confirmed) then
    raise exception 'Para encerrar o jogo, confirme o resultado oficial' using errcode = 'P0001';
  end if;
  -- Jogo interrompido já teve palpites revelados: a trava permanece mesmo
  -- que ele volte a "agendado". Só o admin pode soltá-la, explicitamente.
  if new.status = 'suspended' and old.status <> 'suspended' then
    new.force_locked := true;
  end if;
  return new;
end $$;
create trigger guard_match before update on public.matches
  for each row execute function private.guard_match();

create function private.guard_result() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m public.matches;
begin
  if tg_op = 'UPDATE' and new.match_id <> old.match_id then
    raise exception 'Resultado não pode trocar de jogo' using errcode = 'P0001';
  end if;
  -- FOR UPDATE: espera palpites em gravação antes de calcular os pontos.
  select * into m from public.matches where id = new.match_id for update;
  if clock_timestamp() < m.kickoff then
    raise exception 'O jogo ainda não começou' using errcode = 'P0001';
  end if;
  if m.status in ('postponed','cancelled') then
    raise exception 'Jogo adiado ou cancelado não recebe resultado. Remarque-o antes' using errcode = 'P0001';
  end if;
  new.recorded_by := (select auth.uid());
  new.updated_at  := clock_timestamp();
  return new;
end $$;
create trigger guard_result before insert or update on public.official_results
  for each row execute function private.guard_result();

create function private.compute_ranking(p_season uuid)
returns table (participant_id uuid, name text, avatar_url text, "position" int, points int,
               exact_count int, outcome_count int, predictions_count int)
language sql stable security definer set search_path = '' as $$
  with pts as (
    select s.participant_id,
           sum(s.points)::int as points,
           count(*) filter (where s.points = 10)::int as exact_count,
           count(*) filter (where s.points = 5)::int  as outcome_count
    from public.scores s join public.matches m on m.id = s.match_id
    where m.season_id = p_season group by 1
  ), prd as (
    select p.participant_id, count(*)::int as n
    from public.predictions p join public.matches m on m.id = p.match_id
    where m.season_id = p_season group by 1
  )
  select p.id, p.name, p.avatar_url,
         rank() over (order by coalesce(pts.points,0) desc,
                               coalesce(pts.exact_count,0) desc,
                               coalesce(pts.outcome_count,0) desc)::int,
         coalesce(pts.points,0), coalesce(pts.exact_count,0),
         coalesce(pts.outcome_count,0), coalesce(prd.n,0)
  from public.participants p
  left join pts on pts.participant_id = p.id
  left join prd on prd.participant_id = p.id
  where p.active
$$;

-- Consolida a temporada quando o calendário está completo e todo jogo não
-- cancelado tem resultado confirmado. Correções posteriores refazem a foto final.
create function private.consolidate_season(p_season uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.seasons; v_total int; v_open int; v_rounds int;
begin
  select * into s from public.seasons where id = p_season for update;
  select count(*), count(*) filter (where status not in ('finished','cancelled')), count(distinct round_id)
    into v_total, v_open, v_rounds
    from public.matches where season_id = p_season;

  if v_rounds >= s.total_rounds and v_total >= s.total_rounds * s.matches_per_round and v_open = 0 then
    delete from public.final_standings where season_id = p_season;
    insert into public.final_standings
      select p_season, r.participant_id, r."position", r.name, r.points,
             r.exact_count, r.outcome_count, r.predictions_count
      from private.compute_ranking(p_season) r;
    update public.seasons
       set status = 'finished', finished_at = coalesce(finished_at, clock_timestamp())
     where id = p_season;
  elsif s.status = 'finished' then
    delete from public.final_standings where season_id = p_season;
    update public.seasons set status = 'active', finished_at = null where id = p_season;
  end if;
end $$;

create function private.after_result() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_match uuid := coalesce(new.match_id, old.match_id);
        v_ok boolean := tg_op <> 'DELETE' and new.confirmed;
begin
  delete from public.scores where match_id = v_match;
  if v_ok then
    insert into public.scores (prediction_id, match_id, participant_id, points)
      select p.id, p.match_id, p.participant_id,
             private.calc_points(p.home_goals, p.away_goals, new.home_goals, new.away_goals)
      from public.predictions p where p.match_id = v_match;
    update public.matches set status = 'finished' where id = v_match and status <> 'finished';
  else
    update public.matches set status = 'scheduled' where id = v_match and status = 'finished';
  end if;
  perform private.consolidate_season((select season_id from public.matches where id = v_match));
  return null;
end $$;
create trigger after_result after insert or update or delete on public.official_results
  for each row execute function private.after_result();

create function private.after_match() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    -- Reabrir, adiar, suspender ou cancelar um jogo encerrado anula o resultado e os pontos.
    -- (Resultado parcial de um jogo suspenso é preservado.)
    if new.status in ('postponed','cancelled') and old.status <> new.status then
      delete from public.official_results where match_id = new.id;
    elsif old.status = 'finished' and new.status <> 'finished' then
      delete from public.official_results where match_id = new.id and confirmed;
    end if;
    if new.status is distinct from old.status then
      perform private.consolidate_season(new.season_id);
    end if;
  else
    perform private.consolidate_season(coalesce(new.season_id, old.season_id));
  end if;
  return null;
end $$;
create trigger after_match after insert or delete or update of status on public.matches
  for each row execute function private.after_match();

-- Sempre deve restar ao menos um administrador ativo.
create function private.guard_last_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'admin' and old.active
     and (tg_op = 'DELETE' or new.role <> 'admin' or not new.active) then
    perform pg_advisory_xact_lock(20270001);
    if not exists (select 1 from public.app_users
                   where id <> old.id and role = 'admin' and active) then
      raise exception 'É preciso manter ao menos um administrador ativo' using errcode = 'P0001';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger guard_last_admin before update or delete on public.app_users
  for each row execute function private.guard_last_admin();

create function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
        n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
        k jsonb := coalesce(n, o);
begin
  if tg_op = 'UPDATE' and o = n then return null; end if;
  insert into public.audit_log (actor_id, table_name, action, row_id, old_data, new_data)
  values ((select auth.uid()), tg_table_name, tg_op, coalesce(k->>'id', k->>'match_id'), o, n);
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['app_users','participants','seasons','rounds','clubs','matches','predictions','official_results'] loop
    execute format('create trigger audit after insert or update or delete on public.%I
                    for each row execute function private.audit()', t);
  end loop;
end $$;

create function private.append_only() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception 'O histórico não pode ser alterado' using errcode = 'P0001'; end $$;
create trigger append_only before update or delete on public.audit_log
  for each row execute function private.append_only();
create trigger append_only_truncate before truncate on public.audit_log
  for each statement execute function private.append_only();

-- ------------------------------------------------------------
-- 4) RPCs. As que devolvem listas grandes usam jsonb para não esbarrar
--    no teto de 1000 linhas da API.
-- ------------------------------------------------------------

-- Salva vários palpites. Cada jogo é independente: um bloqueado não derruba os demais.
-- p: [{ "match_id": uuid, "home": int, "away": int }]
create function public.save_predictions(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.my_participant_id();
        i jsonb; v_out jsonb := '[]'; v_ok boolean; v_err text; v_match uuid;
begin
  if v_me is null then
    raise exception 'Somente participantes ativos podem palpitar' using errcode = '42501';
  end if;
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) > 50 then
    raise exception 'Lista de palpites inválida' using errcode = '22023';
  end if;
  -- Ordem fixa evita deadlock entre gravações simultâneas.
  for i in select value from jsonb_array_elements(p) order by value->>'match_id' loop
    v_ok := true; v_err := null;
    begin
      v_match := (i->>'match_id')::uuid;
      insert into public.predictions as t (match_id, participant_id, home_goals, away_goals)
      values (v_match, v_me, (i->>'home')::int, (i->>'away')::int)
      on conflict (match_id, participant_id) do update
        set home_goals = excluded.home_goals, away_goals = excluded.away_goals
        where (t.home_goals, t.away_goals) is distinct from (excluded.home_goals, excluded.away_goals);
    exception
      when raise_exception then v_ok := false; v_err := sqlerrm;
      when check_violation or not_null_violation or foreign_key_violation
        or invalid_text_representation or numeric_value_out_of_range then
        v_ok := false; v_err := 'Placar inválido';
    end;
    v_out := v_out || jsonb_build_object('match_id', i->>'match_id', 'ok', v_ok, 'error', v_err);
  end loop;
  return v_out;
end $$;

create function public.get_ranking(p_season uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when private.is_member() then coalesce(
    (select jsonb_agg(to_jsonb(r) order by r."position", r.name) from private.compute_ranking(p_season) r), '[]') end
$$;

-- Pontos por participante e rodada (só rodadas com jogo corrigido).
create function public.get_round_points(p_season uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when private.is_member() then coalesce((
    select jsonb_agg(to_jsonb(x) order by x.round, x.participant_id) from (
      select s.participant_id, r.number as round, sum(s.points)::int as points,
             count(*) filter (where s.points = 10)::int as exact,
             count(*) filter (where s.points = 5)::int as outcome
      from public.scores s
      join public.matches m on m.id = s.match_id
      join public.rounds r on r.id = m.round_id
      join public.participants p on p.id = s.participant_id and p.active
      where m.season_id = p_season
      group by 1, 2) x), '[]') end
$$;

-- Palpites de todos num jogo. Null = ainda não liberado.
create function public.get_match_predictions(p_match uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when private.is_admin() or (private.is_member() and private.is_revealed(p_match)) then coalesce((
    select jsonb_agg(to_jsonb(x) order by x.points desc nulls last, x.name) from (
      select p.id as participant_id, p.name, p.avatar_url, t.home_goals, t.away_goals, t.updated_at, s.points
      from public.participants p
      left join public.predictions t on t.participant_id = p.id and t.match_id = p_match
      left join public.scores s on s.prediction_id = t.id
      where p.active) x), '[]') end
$$;

create function public.server_now() returns timestamptz
language sql volatile set search_path = '' as $$ select clock_timestamp() $$;

create function public.set_my_avatar(p_url text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_member() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  update public.participants set avatar_url = nullif(p_url,'') where user_id = (select auth.uid());
end $$;

-- Panorama do admin: palpites por rodada e pendências.
create function public.admin_overview(p_season uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when private.is_admin() then jsonb_build_object(
    'participants', (select count(*) from public.participants where active),
    'predictions',  (select count(*) from public.predictions t join public.matches m on m.id = t.match_id where m.season_id = p_season),
    'finished',     (select count(*) from public.matches where season_id = p_season and status = 'finished'),
    'matches',      (select count(*) from public.matches where season_id = p_season and status <> 'cancelled'),
    'awaiting_result', (select count(*) from public.matches where season_id = p_season and status = 'scheduled' and kickoff < clock_timestamp()),
    'exact', (select count(*) from public.scores s join public.matches m on m.id = s.match_id where m.season_id = p_season and s.points = 10),
    'outcome', (select count(*) from public.scores s join public.matches m on m.id = s.match_id where m.season_id = p_season and s.points = 5),
    'miss', (select count(*) from public.scores s join public.matches m on m.id = s.match_id where m.season_id = p_season and s.points = 0),
    'rounds', coalesce((select jsonb_agg(to_jsonb(x) order by x.number) from (
        select r.number, count(distinct m.id)::int as matches, count(t.id)::int as predictions
        from public.rounds r left join public.matches m on m.round_id = r.id and m.status <> 'cancelled'
        left join public.predictions t on t.match_id = m.id
          and exists (select 1 from public.participants p where p.id = t.participant_id and p.active)
        where r.season_id = p_season group by r.number) x), '[]')
  ) end
$$;

-- Importa a tabela. Cada item: {round, home, away, kickoff, confirmed, venue}
-- home/away = sigla do clube. Mando já existente é atualizado (é assim que se
-- aplica cada detalhamento novo da CBF). Tudo ou nada.
create function public.admin_import_matches(p_season uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare i jsonb; v_round uuid; v_h uuid; v_a uuid; v_new int := 0; v_upd int := 0; v_exists boolean; n int := 0;
begin
  if not private.is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  for i in select value from jsonb_array_elements(p) loop
    n := n + 1;
    select id into v_round from public.rounds where season_id = p_season and number = (i->>'round')::int;
    select id into v_h from public.clubs where abbr = i->>'home';
    select id into v_a from public.clubs where abbr = i->>'away';
    if v_round is null or v_h is null or v_a is null then
      raise exception 'Linha %: rodada ou clube não encontrado', n using errcode = 'P0001';
    end if;
    select exists (select 1 from public.matches where season_id = p_season and home_club_id = v_h and away_club_id = v_a) into v_exists;
    insert into public.matches as m (season_id, round_id, home_club_id, away_club_id, kickoff, kickoff_confirmed, venue)
    values (p_season, v_round, v_h, v_a, (i->>'kickoff')::timestamptz, coalesce((i->>'confirmed')::boolean, true), nullif(i->>'venue',''))
    on conflict (season_id, home_club_id, away_club_id) do update
      set round_id = excluded.round_id, kickoff = excluded.kickoff,
          kickoff_confirmed = excluded.kickoff_confirmed, venue = coalesce(excluded.venue, m.venue)
      where m.status in ('scheduled','postponed');
    if v_exists then v_upd := v_upd + 1; else v_new := v_new + 1; end if;
  end loop;
  return jsonb_build_object('created', v_new, 'updated', v_upd);
end $$;

-- ------------------------------------------------------------
-- 5) Permissões + RLS
-- ------------------------------------------------------------

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin(), private.is_member(),
  private.my_participant_id(), private.is_revealed(uuid) to authenticated;
grant execute on function public.save_predictions(jsonb), public.get_ranking(uuid),
  public.get_round_points(uuid), public.get_match_predictions(uuid), public.server_now(),
  public.set_my_avatar(text), public.admin_overview(uuid),
  public.admin_import_matches(uuid, jsonb) to authenticated;

grant select on all tables in schema public to authenticated;
grant insert, update on public.app_users, public.participants, public.clubs, public.seasons, public.rounds to authenticated;
grant insert, update, delete on public.matches, public.official_results to authenticated;
-- predictions, scores, final_standings e audit_log: nenhuma escrita direta.
grant select, insert, update, delete on public.app_users, public.participants to service_role;

do $$ declare t text; begin
  foreach t in array array['app_users','participants','seasons','rounds','clubs','matches','predictions',
                           'official_results','scores','final_standings','audit_log'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
  -- Dados do campeonato: todo membro ativo lê.
  foreach t in array array['participants','seasons','rounds','clubs','matches','official_results','scores','final_standings'] loop
    execute format('create policy membro_le on public.%I for select to authenticated using ((select private.is_member()))', t);
  end loop;
  -- Administração.
  foreach t in array array['app_users','participants','seasons','rounds','clubs','matches','official_results'] loop
    execute format('create policy admin_tudo on public.%I for all to authenticated
                    using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end $$;

create policy propria_conta on public.app_users for select to authenticated using (id = (select auth.uid()));
create policy le_palpites on public.predictions for select to authenticated using (
  participant_id = (select private.my_participant_id())
  or (select private.is_admin())
  or ((select private.is_member()) and private.is_revealed(match_id))
);
create policy admin_le_historico on public.audit_log for select to authenticated using ((select private.is_admin()));

-- ------------------------------------------------------------
-- 6) Tempo real (palpites ficam de fora de propósito)
-- ------------------------------------------------------------
alter publication supabase_realtime add table public.official_results, public.matches, public.rounds, public.seasons;

-- ------------------------------------------------------------
-- 7) Storage: fotos e escudos
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos','fotos', true, 2097152, array['image/png','image/jpeg','image/webp']),
       ('escudos','escudos', true, 1048576, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy bolao_foto_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'fotos' and private.is_member()
  and ((storage.foldername(name))[1] = (select auth.uid())::text or private.is_admin()));
create policy bolao_escudo_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'escudos' and private.is_admin());
