-- Tabela básica da CBF (19/12/2026): 380 jogos, conferida em duas fontes (CNN Brasil e Exame).
-- A CBF ainda não definiu dia e hora exatos: cada jogo fica com o 1º dia da janela da rodada
-- e horário a definir. Depois, reimporte os jogos detalhados em Administração → Temporada.

with janela(numero, inicio, fim) as (values
  (1, date '2027-01-27', date '2027-01-28'),
  (2, date '2027-02-03', date '2027-02-04'),
  (3, date '2027-02-10', date '2027-02-11'),
  (4, date '2027-02-17', date '2027-02-18'),
  (5, date '2027-03-10', date '2027-03-11'),
  (6, date '2027-03-13', date '2027-03-15'),
  (7, date '2027-03-20', date '2027-03-21'),
  (8, date '2027-03-31', date '2027-04-01'),
  (9, date '2027-04-03', date '2027-04-05'),
  (10, date '2027-04-10', date '2027-04-12'),
  (11, date '2027-04-17', date '2027-04-19'),
  (12, date '2027-04-24', date '2027-04-26'),
  (13, date '2027-05-01', date '2027-05-03'),
  (14, date '2027-05-08', date '2027-05-10'),
  (15, date '2027-05-15', date '2027-05-17'),
  (16, date '2027-05-22', date '2027-05-24'),
  (17, date '2027-05-29', date '2027-05-31'),
  (18, date '2027-06-05', date '2027-06-06'),
  (19, date '2027-06-16', date '2027-06-17'),
  (20, date '2027-07-28', date '2027-07-29'),
  (21, date '2027-07-31', date '2027-08-02'),
  (22, date '2027-08-04', date '2027-08-05'),
  (23, date '2027-08-07', date '2027-08-09'),
  (24, date '2027-08-14', date '2027-08-16'),
  (25, date '2027-08-25', date '2027-08-26'),
  (26, date '2027-09-01', date '2027-09-02'),
  (27, date '2027-09-04', date '2027-09-06'),
  (28, date '2027-09-11', date '2027-09-13'),
  (29, date '2027-09-18', date '2027-09-19'),
  (30, date '2027-10-06', date '2027-10-07'),
  (31, date '2027-10-09', date '2027-10-11'),
  (32, date '2027-10-16', date '2027-10-18'),
  (33, date '2027-10-23', date '2027-10-25'),
  (34, date '2027-10-27', date '2027-10-28'),
  (35, date '2027-11-03', date '2027-11-04'),
  (36, date '2027-11-20', date '2027-11-22'),
  (37, date '2027-11-27', date '2027-11-28'),
  (38, date '2027-12-01', date '2027-12-01')
)
update public.rounds r
set starts_on = j.inicio, ends_on = j.fim,
    -- Palpites abrem sozinhos 7 dias antes (ajustável no painel).
    opens_at = (j.inicio - 7)::timestamp at time zone 'America/Sao_Paulo'
from janela j, public.seasons s
where s.year = 2027 and r.season_id = s.id and r.number = j.numero;

with jogo(rodada, mandante, visitante) as (values
  (1,'FLU','MIR'), (1,'VAS','COR'), (1,'PAL','FOR'), (1,'SAO','BAH'), (1,'NOV','CFC'),
  (1,'CAM','JUV'), (1,'GRE','RBB'), (1,'CAP','SAN'), (1,'VIT','CRU'), (1,'VIL','FLA'),
  (2,'FLA','CAP'), (2,'RBB','VIT'), (2,'COR','FLU'), (2,'SAN','CAM'), (2,'MIR','GRE'),
  (2,'CRU','PAL'), (2,'JUV','SAO'), (2,'CFC','VAS'), (2,'BAH','NOV'), (2,'FOR','VIL'),
  (3,'FLU','BAH'), (3,'RBB','MIR'), (3,'PAL','VAS'), (3,'SAO','CRU'), (3,'NOV','SAN'),
  (3,'CAM','COR'), (3,'GRE','FLA'), (3,'CAP','JUV'), (3,'VIT','VIL'), (3,'FOR','CFC'),
  (4,'FLA','FOR'), (4,'VAS','NOV'), (4,'COR','RBB'), (4,'SAN','VIT'), (4,'MIR','SAO'),
  (4,'CRU','FLU'), (4,'JUV','PAL'), (4,'CFC','GRE'), (4,'BAH','CAM'), (4,'VIL','CAP'),
  (5,'FLU','GRE'), (5,'VAS','FLA'), (5,'PAL','MIR'), (5,'SAO','COR'), (5,'NOV','RBB'),
  (5,'CAM','CRU'), (5,'JUV','VIL'), (5,'CAP','CFC'), (5,'BAH','VIT'), (5,'FOR','SAN'),
  (6,'FLA','JUV'), (6,'RBB','CFC'), (6,'COR','NOV'), (6,'SAN','PAL'), (6,'MIR','FOR'),
  (6,'CRU','BAH'), (6,'GRE','CAM'), (6,'CAP','FLU'), (6,'VIT','SAO'), (6,'VIL','VAS'),
  (7,'FLU','VIL'), (7,'VAS','CAP'), (7,'PAL','FLA'), (7,'SAO','GRE'), (7,'NOV','VIT'),
  (7,'CAM','RBB'), (7,'JUV','CRU'), (7,'CFC','MIR'), (7,'BAH','SAN'), (7,'FOR','COR'),
  (8,'FLU','CAM'), (8,'RBB','SAO'), (8,'COR','CFC'), (8,'SAN','FLA'), (8,'MIR','BAH'),
  (8,'CRU','VAS'), (8,'GRE','FOR'), (8,'CAP','NOV'), (8,'VIT','JUV'), (8,'VIL','PAL'),
  (9,'FLA','CRU'), (9,'VAS','GRE'), (9,'PAL','CAP'), (9,'SAN','SAO'), (9,'NOV','MIR'),
  (9,'CAM','VIT'), (9,'JUV','FLU'), (9,'CFC','VIL'), (9,'BAH','COR'), (9,'FOR','RBB'),
  (10,'FLU','FLA'), (10,'RBB','JUV'), (10,'PAL','COR'), (10,'SAO','NOV'), (10,'MIR','CRU'),
  (10,'CAM','CFC'), (10,'GRE','SAN'), (10,'CAP','FOR'), (10,'VIT','VAS'), (10,'VIL','BAH'),
  (11,'FLA','VIT'), (11,'VAS','CAM'), (11,'COR','VIL'), (11,'SAN','MIR'), (11,'NOV','PAL'),
  (11,'CRU','CAP'), (11,'JUV','GRE'), (11,'CFC','SAO'), (11,'BAH','RBB'), (11,'FOR','FLU'),
  (12,'FLU','SAN'), (12,'RBB','CRU'), (12,'COR','JUV'), (12,'SAO','VAS'), (12,'MIR','FLA'),
  (12,'CAM','VIL'), (12,'GRE','CAP'), (12,'CFC','BAH'), (12,'VIT','PAL'), (12,'FOR','NOV'),
  (13,'FLA','COR'), (13,'VAS','RBB'), (13,'PAL','CAM'), (13,'SAN','CFC'), (13,'NOV','FLU'),
  (13,'CRU','GRE'), (13,'JUV','MIR'), (13,'CAP','VIT'), (13,'BAH','FOR'), (13,'VIL','SAO'),
  (14,'FLU','VAS'), (14,'RBB','PAL'), (14,'COR','SAN'), (14,'SAO','CAP'), (14,'NOV','VIL'),
  (14,'CAM','MIR'), (14,'GRE','VIT'), (14,'CFC','CRU'), (14,'BAH','FLA'), (14,'FOR','JUV'),
  (15,'FLA','NOV'), (15,'VAS','BAH'), (15,'PAL','SAO'), (15,'SAN','RBB'), (15,'MIR','COR'),
  (15,'CRU','FOR'), (15,'JUV','CFC'), (15,'CAP','CAM'), (15,'VIT','FLU'), (15,'VIL','GRE'),
  (16,'FLU','PAL'), (16,'RBB','VIL'), (16,'COR','CRU'), (16,'SAN','JUV'), (16,'MIR','VAS'),
  (16,'CAM','SAO'), (16,'GRE','NOV'), (16,'CFC','FLA'), (16,'BAH','CAP'), (16,'FOR','VIT'),
  (17,'FLA','RBB'), (17,'VAS','FOR'), (17,'PAL','GRE'), (17,'SAO','FLU'), (17,'NOV','CAM'),
  (17,'CRU','SAN'), (17,'JUV','BAH'), (17,'CAP','COR'), (17,'VIT','CFC'), (17,'VIL','MIR'),
  (18,'FLA','SAO'), (18,'RBB','FLU'), (18,'COR','VIT'), (18,'SAN','VIL'), (18,'MIR','CAP'),
  (18,'CRU','NOV'), (18,'JUV','VAS'), (18,'CFC','PAL'), (18,'BAH','GRE'), (18,'FOR','CAM'),
  (19,'FLU','CFC'), (19,'VAS','SAN'), (19,'PAL','BAH'), (19,'SAO','FOR'), (19,'NOV','JUV'),
  (19,'CAM','FLA'), (19,'GRE','COR'), (19,'CAP','RBB'), (19,'VIT','MIR'), (19,'VIL','CRU'),
  (20,'FLA','VIL'), (20,'RBB','GRE'), (20,'COR','VAS'), (20,'SAN','CAP'), (20,'MIR','FLU'),
  (20,'CRU','VIT'), (20,'JUV','CAM'), (20,'CFC','NOV'), (20,'BAH','SAO'), (20,'FOR','PAL'),
  (21,'FLU','COR'), (21,'VAS','CFC'), (21,'PAL','CRU'), (21,'SAO','JUV'), (21,'NOV','BAH'),
  (21,'CAM','SAN'), (21,'GRE','MIR'), (21,'CAP','FLA'), (21,'VIT','RBB'), (21,'VIL','FOR'),
  (22,'FLA','GRE'), (22,'VAS','PAL'), (22,'COR','CAM'), (22,'SAN','NOV'), (22,'MIR','RBB'),
  (22,'CRU','SAO'), (22,'JUV','CAP'), (22,'CFC','FOR'), (22,'BAH','FLU'), (22,'VIL','VIT'),
  (23,'FLU','CRU'), (23,'RBB','COR'), (23,'PAL','JUV'), (23,'SAO','MIR'), (23,'NOV','VAS'),
  (23,'CAM','BAH'), (23,'GRE','CFC'), (23,'CAP','VIL'), (23,'VIT','SAN'), (23,'FOR','FLA'),
  (24,'FLA','VAS'), (24,'RBB','NOV'), (24,'COR','SAO'), (24,'SAN','FOR'), (24,'MIR','PAL'),
  (24,'CRU','CAM'), (24,'GRE','FLU'), (24,'CFC','CAP'), (24,'VIT','BAH'), (24,'VIL','JUV'),
  (25,'FLU','CAP'), (25,'VAS','VIL'), (25,'PAL','SAN'), (25,'SAO','VIT'), (25,'NOV','COR'),
  (25,'CAM','GRE'), (25,'JUV','FLA'), (25,'CFC','RBB'), (25,'BAH','CRU'), (25,'FOR','MIR'),
  (26,'FLA','PAL'), (26,'RBB','CAM'), (26,'COR','FOR'), (26,'SAN','BAH'), (26,'MIR','CFC'),
  (26,'CRU','JUV'), (26,'GRE','SAO'), (26,'CAP','VAS'), (26,'VIT','NOV'), (26,'VIL','FLU'),
  (27,'FLA','SAN'), (27,'VAS','CRU'), (27,'PAL','VIL'), (27,'SAO','RBB'), (27,'NOV','CAP'),
  (27,'CAM','FLU'), (27,'JUV','VIT'), (27,'CFC','COR'), (27,'BAH','MIR'), (27,'FOR','GRE'),
  (28,'FLU','JUV'), (28,'RBB','FOR'), (28,'COR','BAH'), (28,'SAO','SAN'), (28,'MIR','NOV'),
  (28,'CRU','FLA'), (28,'GRE','VAS'), (28,'CAP','PAL'), (28,'VIT','CAM'), (28,'VIL','CFC'),
  (29,'FLA','FLU'), (29,'VAS','VIT'), (29,'COR','PAL'), (29,'SAN','GRE'), (29,'NOV','SAO'),
  (29,'CRU','MIR'), (29,'JUV','RBB'), (29,'CFC','CAM'), (29,'BAH','VIL'), (29,'FOR','CAP'),
  (30,'FLU','FOR'), (30,'RBB','BAH'), (30,'PAL','NOV'), (30,'SAO','CFC'), (30,'MIR','SAN'),
  (30,'CAM','VAS'), (30,'GRE','JUV'), (30,'CAP','CRU'), (30,'VIT','FLA'), (30,'VIL','COR'),
  (31,'FLA','MIR'), (31,'VAS','SAO'), (31,'PAL','VIT'), (31,'SAN','FLU'), (31,'NOV','FOR'),
  (31,'CRU','RBB'), (31,'JUV','COR'), (31,'CAP','GRE'), (31,'BAH','CFC'), (31,'VIL','CAM'),
  (32,'FLU','NOV'), (32,'RBB','VAS'), (32,'COR','FLA'), (32,'SAO','VIL'), (32,'MIR','JUV'),
  (32,'CAM','PAL'), (32,'GRE','CRU'), (32,'CFC','SAN'), (32,'VIT','CAP'), (32,'FOR','BAH'),
  (33,'FLA','BAH'), (33,'VAS','FLU'), (33,'PAL','RBB'), (33,'SAN','COR'), (33,'MIR','CAM'),
  (33,'CRU','CFC'), (33,'JUV','FOR'), (33,'CAP','SAO'), (33,'VIT','GRE'), (33,'VIL','NOV'),
  (34,'FLU','VIT'), (34,'RBB','SAN'), (34,'COR','MIR'), (34,'SAO','PAL'), (34,'NOV','FLA'),
  (34,'CAM','CAP'), (34,'GRE','VIL'), (34,'CFC','JUV'), (34,'BAH','VAS'), (34,'FOR','CRU'),
  (35,'FLA','CFC'), (35,'VAS','MIR'), (35,'PAL','FLU'), (35,'SAO','CAM'), (35,'NOV','GRE'),
  (35,'CRU','COR'), (35,'JUV','SAN'), (35,'CAP','BAH'), (35,'VIT','FOR'), (35,'VIL','RBB'),
  (36,'FLU','SAO'), (36,'RBB','FLA'), (36,'COR','CAP'), (36,'SAN','CRU'), (36,'MIR','VIL'),
  (36,'CAM','NOV'), (36,'GRE','PAL'), (36,'CFC','VIT'), (36,'BAH','JUV'), (36,'FOR','VAS'),
  (37,'FLU','RBB'), (37,'VAS','JUV'), (37,'PAL','CFC'), (37,'SAO','FLA'), (37,'NOV','CRU'),
  (37,'CAM','FOR'), (37,'GRE','BAH'), (37,'CAP','MIR'), (37,'VIT','COR'), (37,'VIL','SAN'),
  (38,'FLA','CAM'), (38,'RBB','CAP'), (38,'COR','GRE'), (38,'SAN','VAS'), (38,'MIR','VIT'),
  (38,'CRU','VIL'), (38,'JUV','NOV'), (38,'CFC','FLU'), (38,'BAH','PAL'), (38,'FOR','SAO')
)
insert into public.matches (season_id, round_id, home_club_id, away_club_id, kickoff, kickoff_confirmed)
select r.season_id, r.id, h.id, a.id, r.starts_on::timestamp at time zone 'America/Sao_Paulo', false
from jogo j
join public.seasons s on s.year = 2027
join public.rounds r on r.season_id = s.id and r.number = j.rodada
join public.clubs h on h.abbr = j.mandante
join public.clubs a on a.abbr = j.visitante;

-- Escudos por link. Se um link cair, a tela volta ao brasão de cores; o admin pode enviar outra imagem.
update public.clubs c set crest_url = 'https://a.espncdn.com/i/teamlogos/soccer/500/' || e.id || '.png'
from (values
  ('FLA',819), ('PAL',2029), ('SAN',2674), ('COR',874), ('SAO',2026), ('VAS',3454), ('FLU',3445), ('GRE',6273), ('BAH',9967), ('VIT',3457), ('CRU',2022), ('CAM',7632), ('CAP',3458), ('CFC',3456), ('FOR',6272), ('JUV',6270), ('MIR',9169), ('NOV',18127), ('RBB',6079)
) as e(abbr, id)
where c.abbr = e.abbr;
