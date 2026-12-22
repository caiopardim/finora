import { describe, expect, it } from 'vitest';
import { countdown, fromBrasilia, toBrasilia } from './time';
import { currentRound, lockCode } from './rules';
import { accuracy, evolution, leaders, roundWinners } from './stats';
import { checkFixtures, parseFixtures } from './importer';
import { isValidLogin, loginToEmail } from './login';
import type { Match, Round, RoundPoints } from './types';

describe('horário de Brasília', () => {
  it('converte 15h para 18h UTC e volta', () => {
    expect(fromBrasilia('2027-03-10', '15:00')).toBe('2027-03-10T18:00:00.000Z');
    expect(toBrasilia('2027-03-11T01:30:00Z')).toEqual({ date: '2027-03-10', time: '22:30' });
  });
  it('respeita horário de verão quando existe na base (2018)', () => {
    expect(fromBrasilia('2018-12-10', '15:00')).toBe('2018-12-10T17:00:00.000Z');
  });
  it('contagem regressiva só zera no apito', () => {
    expect(countdown(1)).toBe('00:00:01');
    expect(countdown(0)).toBe('00:00:00');
    expect(countdown(90061000)).toBe('1d 01:01:01');
  });
});

describe('bloqueio', () => {
  const k = Date.parse('2027-03-10T18:00:00Z');
  const m = { status: 'scheduled', kickoff: '2027-03-10T18:00:00Z', force_locked: false } as Match;
  const r = { status: 'open', opens_at: null } as Round; const s = { status: 'active' } as const;
  it('aberto às 14:59:59.999, bloqueado às 15:00', () => {
    expect(lockCode(m, r, s, k - 1)).toBeNull();
    expect(lockCode(m, r, s, k)).toBe('iniciado');
  });
  it('é por jogo, e a rodada abre na data programada', () => {
    expect(lockCode({ ...m, kickoff: '2027-03-11T18:00:00Z' }, r, s, k)).toBeNull();
    const p = { status: 'scheduled', opens_at: '2027-03-09T00:00:00Z' } as Round;
    expect(lockCode(m, p, s, Date.parse('2027-03-08T00:00:00Z'))).toBe('futura');
    expect(lockCode(m, p, s, k - 1)).toBeNull();
    expect(lockCode({ ...m, status: 'postponed' }, r, s, k - 1)).toBe('adiado');
  });
  it('rodada atual ignora jogo adiado antigo', () => {
    const g = (kickoff: string, status = 'scheduled') => ({ kickoff, status }) as Match;
    const rounds = [{ number: 1, matches: [g('2027-01-27T18:00:00Z', 'postponed')] }, { number: 2, matches: [g('2027-02-03T18:00:00Z')] }];
    expect(currentRound(rounds, Date.parse('2027-02-01T00:00:00Z'))?.number).toBe(2);
    expect(currentRound(rounds, Date.parse('2028-02-01T00:00:00Z'))?.number).toBe(2);
  });
});

describe('estatísticas', () => {
  const rows = [{ participant_id: 'a', name: 'A' }, { participant_id: 'b', name: 'B' }, { participant_id: 'c', name: 'C' }];
  const p = (participant_id: string, round: number, exact: number, outcome: number): RoundPoints => ({ participant_id, round, exact, outcome, points: exact * 10 + outcome * 5 });
  const rp = [p('a', 1, 1, 0), p('b', 1, 0, 2), p('c', 1, 1, 0), p('b', 2, 1, 0)];
  it('evolução acumula e aplica desempate', () => {
    const e = evolution(rows, rp);
    expect(e.map((s) => s.points.map((x) => x.position))).toEqual([[1, 2], [3, 1], [1, 2]]);
  });
  it('vencedores da rodada com empate', () => {
    expect(roundWinners(rp)[0].ids).toEqual(['a', 'b', 'c']);
    expect(roundWinners(rp)[1]).toEqual({ round: 2, points: 10, ids: ['b'] });
    expect(leaders([], () => 1).items).toEqual([]);
  });
  it('aproveitamento', () => { expect(accuracy(25, 5)).toBe(50); expect(accuracy(0, 0)).toBe(0); });
});

describe('importador', () => {
  const clubs = [{ name: 'São Paulo', abbr: 'SAO' }, { name: 'Vasco', abbr: 'VAS' }, { name: 'Atlético-MG', abbr: 'CAM' }];
  it('lê nomes com e sem acento, hora opcional', () => {
    const { rows, errors } = parseFixtures('rodada;mandante;visitante;data;hora\n1;sao paulo;VAS;27/01/2027;21h30;Morumbis\n2;Atlético;Vasco;03/02/2027;', clubs);
    expect(errors).toEqual([]);
    expect(rows[0]).toMatchObject({ round: 1, home: 'SAO', away: 'VAS', confirmed: true, kickoff: '2027-01-28T00:30:00.000Z', venue: 'Morumbis' });
    expect(rows[1]).toMatchObject({ home: 'CAM', confirmed: false, kickoff: '2027-02-03T03:00:00.000Z' });
  });
  it('aponta linhas com erro', () => {
    expect(parseFixtures('39;SAO;VAS;27/01/2027\n1;XYZ;VAS;27/01/2027\n1;SAO;VAS;31/02/2027\n1;SAO;VAS;01/02/2027;25:00', clubs).errors).toHaveLength(4);
  });
  it('acusa clube repetido e rodada incompleta', () => {
    expect(checkFixtures([{ round: 1, home: 'SAO', away: 'VAS' }, { round: 1, home: 'SAO', away: 'CAM' }])).toEqual(['Rodada 1: SAO joga mais de uma vez', 'Rodada 1: 2 de 10 jogos']);
  });
});

it('login', () => {
  expect(isValidLogin('joao.silva')).toBe(true); expect(isValidLogin('a b')).toBe(false); expect(isValidLogin('x@y.com')).toBe(true);
  expect(loginToEmail('ana')).toBe('ana@bolao.local'); expect(loginToEmail('x@y.com')).toBe('x@y.com');
});
