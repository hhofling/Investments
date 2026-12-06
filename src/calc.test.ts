import { describe, expect, it } from 'vitest';
import { balanceSheet, debtCosts, goalProgress, investmentSummary, loanToValue, monthsBetween, monthsToPayoff } from './calc';
import { emptyHousehold, exampleHousehold, normalize } from './store';

describe('balansräkning', () => {
  it('summerar tillgångar, skulder och eget kapital', () => {
    const h = exampleHousehold();
    const bs = balanceSheet(h);
    // 3 800 000 + 120 000 + 85 000 + 640 000 + investeringar 411 800
    expect(bs.totalAssets).toBe(5_056_800);
    expect(bs.totalLiabilities).toBe(2_625_000);
    expect(bs.equity).toBe(2_431_800);
    expect(bs.totalFixedAssets + bs.totalCurrentAssets).toBe(bs.totalAssets);
    expect(bs.solidity).toBeCloseTo(2_431_800 / 5_056_800);
  });

  it('balanserar alltid (tillgångar = eget kapital + skulder)', () => {
    const h = exampleHousehold();
    h.liabilities.push({ id: 'x', name: 'Kort', category: 'kredit', balance: 10_000, interestRate: 18, monthlyAmortization: 1000 });
    const bs = balanceSheet(h);
    expect(bs.shortTermLiabilities).toEqual([{ label: 'Kreditkort / konto', amount: 10_000 }]);
    expect(bs.totalAssets).toBe(bs.equity + bs.totalLiabilities);
  });

  it('hanterar tomt hushåll', () => {
    const bs = balanceSheet(emptyHousehold());
    expect(bs.totalAssets).toBe(0);
    expect(bs.solidity).toBeNull();
    expect(bs.debtToEquity).toBeNull();
  });
});

describe('skulder', () => {
  it('räknar ränta och amortering per månad', () => {
    const dc = debtCosts([{ id: '1', name: 'Bolån', category: 'bolan', balance: 1_200_000, interestRate: 4, monthlyAmortization: 2_000 }]);
    expect(dc.monthlyInterest).toBe(4_000);
    expect(dc.monthlyTotal).toBe(6_000);
    expect(dc.averageRate).toBe(4);
  });

  it('belåningsgrad och återbetalningstid', () => {
    const h = exampleHousehold();
    expect(loanToValue(h, 'a1')).toBeCloseTo(2_450_000 / 3_800_000);
    expect(loanToValue(h, 'a3')).toBe(0);
    expect(monthsToPayoff(h.liabilities[1])).toBe(33);
    expect(monthsToPayoff({ ...h.liabilities[1], monthlyAmortization: 0 })).toBeNull();
  });
});

describe('investeringar', () => {
  it('räknar avkastning och grupperar', () => {
    const s = investmentSummary(exampleHousehold().investments);
    expect(s.costBasis).toBe(335_000);
    expect(s.marketValue).toBe(411_800);
    expect(s.gain).toBe(76_800);
    expect(s.byAccount).toEqual([{ label: 'ISK', amount: 411_800 }]);
    expect(s.byType[0]).toEqual({ label: 'fond', amount: 359_500 });
  });
});

describe('mål', () => {
  const today = new Date('2026-01-15T12:00:00');

  it('räknar månader till deadline', () => {
    expect(monthsBetween(today, '2026-12-31')).toBe(11);
    expect(monthsBetween(today, '2025-01-01')).toBe(0);
  });

  it('sparmål: kvar och månadsbelopp', () => {
    const h = exampleHousehold();
    const gp = goalProgress({ id: 'g', name: 'Buffert', kind: 'sparande', targetAmount: 100_000, savedAmount: 40_000, deadline: '2026-07-15' }, h, today);
    expect(gp.remaining).toBe(60_000);
    expect(gp.monthsLeft).toBe(6);
    expect(gp.monthlyNeeded).toBe(10_000);
    expect(gp.progress).toBeCloseTo(0.4);
  });

  it('nettoförmögenhetsmål använder eget kapital', () => {
    const h = exampleHousehold();
    const gp = goalProgress(h.goals[1], h, today);
    expect(gp.current).toBe(2_431_800);
  });

  it('skuldmål mäter framsteg från startnivån', () => {
    const h = exampleHousehold();
    const gp = goalProgress({ id: 'g', name: 'Ner till 2 mkr', kind: 'skuldfri', targetAmount: 2_000_000, savedAmount: 0, startAmount: 2_825_000, deadline: '2030-01-15' }, h, today);
    expect(gp.remaining).toBe(625_000);
    expect(gp.progress).toBeCloseTo(200_000 / 825_000);
    expect(gp.reached).toBe(false);
  });

  it('passerad deadline ger null i månadsbelopp', () => {
    const gp = goalProgress({ id: 'g', name: 'x', kind: 'sparande', targetAmount: 10, savedAmount: 0, deadline: '2020-01-01' }, emptyHousehold(), today);
    expect(gp.monthlyNeeded).toBeNull();
  });
});

describe('import', () => {
  it('normaliserar trasig eller ofullständig data', () => {
    expect(normalize(null).currency).toBe('SEK');
    const n = normalize({ name: 'Familjen AB', assets: 'nope' });
    expect(n.name).toBe('Familjen AB');
    expect(n.assets).toEqual([]);
  });
});
