import { useEffect, useState } from 'react';
import type { Household } from './types';

const STORAGE_KEY = 'hushallet-ab/v1';

export const emptyHousehold = (): Household => ({
  name: 'Hushållet AB',
  currency: 'SEK',
  assets: [],
  liabilities: [],
  investments: [],
  goals: [],
  snapshots: [],
});

/** Validerar grovt och fyller i saknade fält, så att gamla/importerade filer fungerar. */
export function normalize(raw: unknown): Household {
  const base = emptyHousehold();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Household>;
  const arr = <T,>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);
  return {
    name: typeof r.name === 'string' && r.name ? r.name : base.name,
    currency: typeof r.currency === 'string' && r.currency ? r.currency : base.currency,
    assets: arr(r.assets),
    liabilities: arr(r.liabilities),
    investments: arr(r.investments),
    goals: arr(r.goals),
    snapshots: arr(r.snapshots),
  };
}

export function load(): Household {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    return s ? normalize(JSON.parse(s)) : emptyHousehold();
  } catch {
    return emptyHousehold();
  }
}

export function useHousehold() {
  const [household, setHousehold] = useState<Household>(load);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(household));
  }, [household]);
  return [household, setHousehold] as const;
}

export function exampleHousehold(): Household {
  return {
    ...emptyHousehold(),
    assets: [
      { id: 'a1', name: 'Bostadsrätt', category: 'bostad', value: 3_800_000 },
      { id: 'a2', name: 'Bil', category: 'fordon', value: 120_000 },
      { id: 'a3', name: 'Buffertkonto', category: 'bank', value: 85_000 },
      { id: 'a4', name: 'Tjänstepension', category: 'pension', value: 640_000 },
    ],
    liabilities: [
      { id: 'l1', name: 'Bolån SEB', category: 'bolan', balance: 2_450_000, interestRate: 3.2, monthlyAmortization: 4_100, securedBy: 'a1' },
      { id: 'l2', name: 'Billån', category: 'billan', balance: 65_000, interestRate: 6.9, monthlyAmortization: 2_000, securedBy: 'a2' },
      { id: 'l3', name: 'CSN', category: 'csn', balance: 110_000, interestRate: 1.7, monthlyAmortization: 1_050 },
    ],
    investments: [
      { id: 'i1', name: 'Global indexfond', type: 'fond', account: 'ISK', costBasis: 210_000, marketValue: 268_000 },
      { id: 'i2', name: 'Sverigefond', type: 'fond', account: 'ISK', costBasis: 80_000, marketValue: 91_500 },
      { id: 'i3', name: 'Investmentbolag', type: 'aktie', account: 'ISK', costBasis: 45_000, marketValue: 52_300 },
    ],
    goals: [
      { id: 'g1', name: 'Buffert 6 månader', kind: 'sparande', targetAmount: 150_000, savedAmount: 85_000, deadline: '2027-12-31' },
      { id: 'g2', name: 'Nettoförmögenhet 3 mkr', kind: 'nettoformogenhet', targetAmount: 3_000_000, savedAmount: 0, deadline: '2030-12-31' },
      { id: 'g3', name: 'Bli av med CSN och billån', kind: 'skuldfri', targetAmount: 2_450_000, savedAmount: 0, startAmount: 2_625_000, deadline: '2029-06-30' },
    ],
  };
}
