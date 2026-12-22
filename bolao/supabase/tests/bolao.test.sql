begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(56);

-- ---------- cenário ----------
insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-0000000000a0','adm@x'),('00000000-0000-0000-0000-0000000000a1','ana@x'),
 ('00000000-0000-0000-0000-0000000000a2','bia@x'),('00000000-0000-0000-0000-0000000000a3','caio@x'),
 ('00000000-0000-0000-0000-0000000000a4','semconta@x');
insert into app_users (id, login, role) values
 ('00000000-0000-0000-0000-0000000000a0','adm','admin'),('00000000-0000-0000-0000-0000000000a1','ana','participant'),
 ('00000000-0000-0000-0000-0000000000a2','bia','participant'),('00000000-0000-0000-0000-0000000000a3','caio','participant');
insert into participants (id, user_id, name) values
 ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000a1','Ana'),
 ('00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-0000000000a2','Bia'),
 ('00000000-0000-0000-0000-0000000000b3','00000000-0000-0000-0000-0000000000a3','Caio');
-- temporada mínima: 2 rodadas de 1 jogo (m1, m2) + rodada 3 para prazos
insert into seasons (id, name, year, total_rounds, matches_per_round) values ('00000000-0000-0000-0000-0000000000c0','T',2099,3,1);
insert into rounds (id, season_id, number, status, opens_at) values
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c0',1,'open',null),
 ('00000000-0000-0000-0000-0000000000d2','00000000-0000-0000-0000-0000000000c0',2,'scheduled',now() - interval '1 minute'),
 ('00000000-0000-0000-0000-0000000000d3','00000000-0000-0000-0000-0000000000c0',3,'scheduled',now() + interval '1 day');
create function pg_temp.club(a text) returns uuid language sql as $$ select id from public.clubs where abbr = a $$;
insert into matches (id, season_id, round_id, home_club_id, away_club_id, kickoff) values
 ('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000c0','00000000-0000-0000-0000-0000000000d1',pg_temp.club('FLA'),pg_temp.club('PAL'),now()+interval '1 hour'),
 ('00000000-0000-0000-0000-0000000000e4','00000000-0000-0000-0000-0000000000c0','00000000-0000-0000-0000-0000000000d1',pg_temp.club('BAH'),pg_temp.club('VIT'),now()-interval '1 second'),
 ('00000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000c0','00000000-0000-0000-0000-0000000000d2',pg_temp.club('SAN'),pg_temp.club('COR'),now()+interval '2 hours'),
 ('00000000-0000-0000-0000-0000000000e3','00000000-0000-0000-0000-0000000000c0','00000000-0000-0000-0000-0000000000d3',pg_temp.club('GRE'),pg_temp.club('JUV'),now()+interval '3 hours');
create function pg_temp.login(n text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000'||n,'role','authenticated')::text, true) $$;
create function pg_temp.bet(m text, h int, a int) returns jsonb language sql as $$
  select public.save_predictions(jsonb_build_array(jsonb_build_object('match_id','00000000-0000-0000-0000-0000000000'||m,'home',h,'away',a)))->0 $$;
create function pg_temp.pts() returns text language sql as $$
  select string_agg((r->>'name')||':'||(r->>'position')||':'||(r->>'points')||':'||(r->>'exact_count')||':'||(r->>'outcome_count')||':'||(r->>'predictions_count'), ' ' order by r->>'name')
  from jsonb_array_elements(public.get_ranking('00000000-0000-0000-0000-0000000000c0')) r $$;

-- ---------- pontuação (tabela do regulamento) ----------
select is(private.calc_points(2,1,2,1),10,'2x1 / 2x1 = 10');
select is(private.calc_points(3,2,2,1),5,'3x2 / 2x1 = 5');
select is(private.calc_points(1,0,2,1),5,'1x0 / 2x1 = 5');
select is(private.calc_points(1,2,2,1),0,'1x2 / 2x1 = 0');
select is(private.calc_points(2,2,1,1),5,'2x2 / 1x1 = 5');
select is(private.calc_points(1,1,1,1),10,'1x1 / 1x1 = 10');
select is(private.calc_points(1,2,0,2),5,'1x2 / 0x2 = 5');

-- ---------- palpites ----------
set local role authenticated;
select pg_temp.login('a1');
select is(pg_temp.bet('e1',1,0)->>'ok','true','palpita em rodada aberta');
select is(pg_temp.bet('e1',2,1)->>'ok','true','edita antes do jogo');
select is((select count(*)::int from predictions),1,'um único palpite por jogo');
select is(pg_temp.bet('e4',1,0)->>'error','Palpite bloqueado: jogo_iniciado','bloqueia após o apito, com a rodada ainda aberta');
select is(pg_temp.bet('e2',0,0)->>'ok','true','rodada abre sozinha na data programada');
select is(pg_temp.bet('e3',0,0)->>'error','Palpite bloqueado: rodada_nao_aberta','rodada futura recusa');
select is(pg_temp.bet('e1',-1,0)->>'error','Placar inválido','placar negativo recusado');
select is(pg_temp.bet('e1',null,0)->>'error','Placar inválido','placar vazio recusado');
select is((select string_agg(x->>'ok',',') from jsonb_array_elements(save_predictions(
  '[{"match_id":"00000000-0000-0000-0000-0000000000e4","home":1,"away":1},{"match_id":"00000000-0000-0000-0000-0000000000e1","home":2,"away":1}]')) x),
  'true,false','jogo bloqueado não derruba os demais do lote');
select throws_ok($$insert into predictions(match_id,participant_id,home_goals,away_goals) values('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000b1',1,1)$$,'42501',null,'INSERT direto negado');
select throws_ok($$update predictions set home_goals=9$$,'42501',null,'UPDATE direto negado');
select throws_ok($$delete from predictions$$,'42501',null,'DELETE direto negado');

-- ---------- permissões do participante ----------
select throws_ok($$insert into official_results(match_id,home_goals,away_goals,confirmed) values('00000000-0000-0000-0000-0000000000e4',1,0,true)$$,'42501',null,'participante não lança resultado');
update matches set kickoff = now() + interval '9 days';
update app_users set role = 'admin';
update participants set name = 'Hacker';
reset role;
select is((select count(*)::int from matches where season_id='00000000-0000-0000-0000-0000000000c0' and kickoff > now()+interval '8 days'),0,'participante não altera jogo');
select is((select count(*)::int from app_users where role='admin'),1,'participante não se promove a admin');
select is((select count(*)::int from participants where name='Hacker'),0,'participante não altera cadastros');
set local role authenticated;
select is((select count(*)::int from audit_log),0,'participante não lê o histórico');
select is((select count(*)::int from app_users),1,'participante só vê a própria conta');
select is(admin_overview('00000000-0000-0000-0000-0000000000c0'),null,'participante não vê o painel');
select throws_ok($$select admin_import_matches('00000000-0000-0000-0000-0000000000c0','[]')$$,'42501',null,'participante não importa tabela');

-- ---------- visibilidade ----------
select pg_temp.login('a2');
select is(pg_temp.bet('e1',3,2)->>'ok','true','Bia palpita');
select is((select count(*)::int from predictions),1,'Bia não vê palpite da Ana antes do jogo');
select is(get_match_predictions('00000000-0000-0000-0000-0000000000e1'),null,'RPC também esconde antes do jogo');
select pg_temp.login('a4');
select is((select count(*)::int from matches),0,'conta sem cadastro não vê nada');
select is(get_ranking('00000000-0000-0000-0000-0000000000c0'),null,'conta sem cadastro não vê ranking');
select throws_ok($$select save_predictions('[]')$$,'42501',null,'conta sem cadastro não palpita');
select pg_temp.login('a3');
select is(pg_temp.bet('e1',0,2)->>'ok','true','Caio palpita');

-- ---------- resultado ----------
select pg_temp.login('a0');
select throws_ok($$insert into official_results(match_id,home_goals,away_goals,confirmed) values('00000000-0000-0000-0000-0000000000e1',2,1,true)$$,'P0001','O jogo ainda não começou','sem resultado antes do jogo');
delete from matches where id='00000000-0000-0000-0000-0000000000e4';
update matches set kickoff = now() - interval '1 minute' where id='00000000-0000-0000-0000-0000000000e1';
insert into official_results(match_id,home_goals,away_goals) values('00000000-0000-0000-0000-0000000000e1',2,1);
select is((select count(*)::int from scores),0,'resultado não confirmado não pontua');
update official_results set confirmed = true;
select is(pg_temp.pts(),'Ana:1:10:1:0:2 Bia:2:5:0:1:1 Caio:3:0:0:0:1','confirmação pontua todos');
select is((select status from matches where id='00000000-0000-0000-0000-0000000000e1'),'finished','jogo encerrado automaticamente');
update official_results set home_goals = 0, away_goals = 2;
select is(pg_temp.pts(),'Ana:2:0:0:0:2 Bia:2:0:0:0:1 Caio:1:10:1:0:1','correção recalcula, e empate total divide a posição');
select throws_ok($$update matches set home_club_id = pg_temp.club('CRU') where id='00000000-0000-0000-0000-0000000000e1'$$,'P0001',null,'não troca clube com palpites');

select pg_temp.login('a2');
select is((select count(*)::int from predictions where match_id='00000000-0000-0000-0000-0000000000e1'),3,'após o jogo, palpites liberados');
reset role; update seasons set reveal_predictions=false where year=2099; set local role authenticated;
select is((select count(*)::int from predictions where match_id='00000000-0000-0000-0000-0000000000e1'),1,'admin pode desligar a liberação');

-- ---------- adiado / suspenso / fechado ----------
select pg_temp.login('a0');
update rounds set status='closed' where number=2 and season_id='00000000-0000-0000-0000-0000000000c0';
select pg_temp.login('a1');
select is(pg_temp.bet('e2',1,1)->>'error','Palpite bloqueado: rodada_encerrada','rodada fechada à mão bloqueia');
select pg_temp.login('a0');
update rounds set status='open' where season_id='00000000-0000-0000-0000-0000000000c0';
update matches set status='suspended' where id='00000000-0000-0000-0000-0000000000e2';
update matches set status='scheduled' where id='00000000-0000-0000-0000-0000000000e2';
select pg_temp.login('a1');
select is(pg_temp.bet('e2',1,1)->>'error','Palpite bloqueado: bloqueado_admin','jogo suspenso continua travado ao ser remarcado');
select pg_temp.login('a0');
update matches set status='postponed' where id='00000000-0000-0000-0000-0000000000e1';
select is((select count(*)::int from scores),0,'adiar jogo encerrado anula os pontos');

-- ---------- encerramento ----------
update matches set status='scheduled', kickoff = now()-interval '1 minute' where season_id='00000000-0000-0000-0000-0000000000c0';
insert into official_results(match_id,home_goals,away_goals,confirmed) values
 ('00000000-0000-0000-0000-0000000000e1',2,1,true),('00000000-0000-0000-0000-0000000000e2',0,0,true);
select is((select status from seasons where year=2099),'active','falta jogo: temporada segue');
update matches set status='cancelled' where id='00000000-0000-0000-0000-0000000000e3';
select is((select status from seasons where year=2099),'finished','último jogo resolvido encerra a temporada');
select is((select name||':'||points from final_standings where position=1),'Ana:20','campeã declarada');
update official_results set home_goals=0, away_goals=2 where match_id='00000000-0000-0000-0000-0000000000e1';
select is((select string_agg(name||':'||points||':'||position,' ' order by name) from final_standings),'Ana:10:1 Bia:0:3 Caio:10:1','correção tardia refaz a classificação final');
update matches set status='scheduled' where id='00000000-0000-0000-0000-0000000000e3';
select is((select status||':'||(select count(*) from final_standings) from seasons where year=2099),'active:0','reabrir jogo reabre a temporada');

-- ---------- auditoria e travas ----------
select ok((select count(*) from audit_log where table_name='predictions' and action='UPDATE' and old_data->>'home_goals'='1' and new_data->>'home_goals'='2')=1,'histórico guarda palpite antigo e novo');
select throws_ok($$update app_users set active=false where login='adm'$$,'P0001',null,'último admin não pode ser desativado');
update app_users set active=false where login='ana';
select pg_temp.login('a1');
select is((select count(*)::int from matches),0,'conta desativada perde acesso');
reset role;
select throws_ok($$delete from audit_log$$,'P0001',null,'histórico é imutável até para o dono do banco');
select throws_ok($$update predictions set home_goals = 7 where match_id='00000000-0000-0000-0000-0000000000e1'$$,'P0001',null,'trigger barra gravação tardia até para o dono do banco');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r' and not relrowsecurity),0,'RLS ligado em todas as tabelas');
select * from finish();
rollback;
