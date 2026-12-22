# Bolão Brasileirão 2027

App de palpites do Brasileirão Série A 2027. Next.js 16 + Supabase (Auth, Postgres, RLS, Realtime, Storage).
É independente do Finora: use um **projeto Supabase separado**.

## Colocar no ar

1. **Supabase**: crie um projeto novo. No SQL Editor, rode em ordem:
   - `supabase/migrations/20261222000001_schema.sql`
   - `supabase/migrations/20261222000002_temporada_2027.sql`
   - `supabase/migrations/20261222000003_tabela_oficial.sql` (os 380 jogos e os escudos)
2. **Bloqueie o autocadastro**: Authentication → Sign In / Providers → desligue *Allow new users to sign up*.
   (Mesmo que alguém crie conta, o RLS não mostra nada a quem não foi cadastrado pelo admin.)
3. **Primeiro administrador**: Authentication → Users → *Add user*, com *Auto Confirm User*. Depois rode
   `supabase/primeiro_admin.sql` com seu email.
4. **Vercel**: importe o repositório com *Root Directory* = `bolao` e defina as variáveis de `.env.example`.
   `SUPABASE_SERVICE_ROLE_KEY` é secreta e só roda no servidor.
5. **No app**, em Administração:
   - *Participantes* → cadastre as pessoas (login + senha inicial);
   - *Temporada* → os 380 jogos já vêm cadastrados, com palpites abrindo 7 dias antes de cada rodada. Ajuste se quiser.
   - *Clubes* → envie o escudo do Vila Nova (os outros 19 já vêm; ele usa um brasão de cores até lá).

### Formato da tabela

Uma linha por jogo, colada do Excel ou separada por `;`. Aceita nome ou sigla do clube. A tela confere clube
repetido, confronto duplicado e rodada incompleta.

```
rodada;mandante;visitante;data;hora;estádio
1;Fluminense;Mirassol;27/01/2027
1;Vasco;Corinthians;27/01/2027;21:30;São Januário
```

A CBF detalha dias e horários em blocos ao longo do ano. **Reimporte** as linhas detalhadas: os jogos são
atualizados pelo confronto, sem perder palpites. Sem hora, o jogo bloqueia à 0h do dia informado: a trava
pode chegar cedo, nunca tarde.

## Onde ficam as regras

| Regra | Onde |
|---|---|
| Prazo, por jogo, no relógio do servidor | trigger `guard_prediction` + `private.lock_reason` |
| Um palpite por jogo | `unique (match_id, participant_id)` |
| 10 / 5 / 0 pontos | `private.calc_points` |
| Recálculo ao confirmar ou corrigir | trigger `after_result` |
| Ranking e desempate | `private.compute_ranking` |
| Campeão automático (e desfazer, se um jogo for reaberto) | `private.consolidate_season` |
| Palpites alheios só após o início | `private.is_revealed` + RLS |
| Histórico imutável | tabela `audit_log` |

`src/lib/rules.ts` repete o bloqueio só para a tela; quem decide é o banco.

## Desenvolvimento

```bash
npm install
npx supabase start        # exige Docker; aplica as migrations
cp .env.example .env.local # preencha com as chaves que o comando acima mostra
npm run dev               # http://localhost:3100
```

```bash
npm run typecheck && npm test   # regras puras (Vitest)
npm run test:db                 # regras, permissões e RLS (pgTAP)
```
