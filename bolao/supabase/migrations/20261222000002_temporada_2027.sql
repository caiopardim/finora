-- Temporada 2027: 38 rodadas e os 20 clubes da Série A.
insert into public.seasons (name, year) values ('Brasileirão Série A 2027', 2027);

insert into public.rounds (season_id, number)
select s.id, n from public.seasons s, generate_series(1, 38) n where s.year = 2027;

insert into public.clubs (name, abbr, state, color1, color2, pattern) values
  ('Athletico-PR',        'CAP','PR','#c8102e','#111111','stripes'),
  ('Atlético-MG',         'CAM','MG','#111111','#ffffff','stripes'),
  ('Bahia',               'BAH','BA','#0067b1','#e2231a','half'),
  ('Corinthians',         'COR','SP','#ffffff','#111111','solid'),
  ('Coritiba',            'CFC','PR','#ffffff','#00544d','hoops'),
  ('Cruzeiro',            'CRU','MG','#0a4ea2','#ffffff','solid'),
  ('Flamengo',            'FLA','RJ','#c3281e','#111111','hoops'),
  ('Fluminense',          'FLU','RJ','#7a1437','#00613c','stripes'),
  ('Fortaleza',           'FOR','CE','#0d3b8c','#d71920','hoops'),
  ('Grêmio',              'GRE','RS','#0d80bf','#111111','stripes'),
  ('Juventude',           'JUV','RS','#00793b','#ffffff','stripes'),
  ('Mirassol',            'MIR','SP','#ffd200','#00693e','half'),
  ('Novorizontino',       'NOV','SP','#f9c900','#111111','stripes'),
  ('Palmeiras',           'PAL','SP','#006437','#ffffff','solid'),
  ('Red Bull Bragantino', 'RBB','SP','#ffffff','#d2003c','sash'),
  ('Santos',              'SAN','SP','#ffffff','#111111','stripes'),
  ('São Paulo',           'SAO','SP','#ffffff','#d50000','hoops'),
  ('Vasco',               'VAS','RJ','#111111','#ffffff','sash'),
  ('Vila Nova',           'VIL','GO','#d4161c','#ffffff','solid'),
  ('Vitória',             'VIT','BA','#d4161c','#111111','hoops');
