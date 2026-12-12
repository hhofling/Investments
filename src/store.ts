import { useEffect, useRef, useState } from 'react';
import { cloudDoc, type DocRef } from './platform';
import type { Household } from './types';

const STORAGE_KEY = 'hushallet-ab/v1';

export const emptyHousehold = (): Household => ({
  name: 'Hushållet AB',
  currency: 'SEK',
  assets: [],
  liabilities: [],
  investments: [],
  goals: [],
  incomes: [],
  expenses: [],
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
    incomes: arr(r.incomes),
    expenses: arr(r.expenses),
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

function saveLocal(h: Household) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(h));
  } catch {
    /* localStorage kan saknas i vissa vyer */
  }
}

const hasData = (h: Household) =>
  h.assets.length + h.liabilities.length + h.investments.length + h.goals.length + h.incomes.length + h.expenses.length + h.snapshots.length > 0;

/** 'local' = bara i webbläsaren, 'cloud' = synkas till ditt claude.ai-konto. */
export type SyncStatus = 'local' | 'connecting' | 'cloud' | 'saving' | 'error';

export function useHousehold() {
  const [household, setHousehold] = useState<Household>(load);
  const [status, setStatus] = useState<SyncStatus>('connecting');
  const doc = useRef<DocRef | null>(null);
  const ready = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  // Koppla upp mot molnlagring om appen körs som claude.ai-artifact.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ref = await cloudDoc();
      if (cancelled) return;
      if (!ref) return setStatus('local');
      try {
        const snap = await ref.get();
        if (cancelled) return;
        if (snap.exists) {
          setHousehold(normalize(snap.data()));
        } else if (!snap.metadata?.fromCache) {
          const local = load();
          if (hasData(local)) await ref.set(JSON.parse(JSON.stringify(local)));
        } else {
          return setStatus('error');
        }
        doc.current = ref;
        ready.current = true;
        setStatus('cloud');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    saveLocal(household);
    if (!ready.current || !doc.current) return;
    window.clearTimeout(timer.current);
    setStatus('saving');
    const ref = doc.current;
    timer.current = window.setTimeout(() => {
      ref
        .set(JSON.parse(JSON.stringify(household)))
        .then(() => setStatus('cloud'))
        .catch(() => setStatus('error'));
    }, 600);
  }, [household]);

  return [household, setHousehold, status] as const;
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
    incomes: [
      { id: 'n1', name: 'Lön person 1', category: 'lon', amount: 32_500, frequency: 'manad' },
      { id: 'n2', name: 'Lön person 2', category: 'lon', amount: 29_800, frequency: 'manad' },
      { id: 'n3', name: 'Barnbidrag', category: 'bidrag', amount: 1_250, frequency: 'manad' },
      { id: 'n4', name: 'Utdelningar', category: 'kapital', amount: 6_000, frequency: 'ar' },
    ],
    expenses: [
      { id: 'e1', name: 'Månadsavgift BRF', category: 'boende', amount: 4_850, frequency: 'manad' },
      { id: 'e2', name: 'El och bredband', category: 'boende', amount: 1_400, frequency: 'manad' },
      { id: 'e3', name: 'Mat', category: 'mat', amount: 11_000, frequency: 'manad' },
      { id: 'e4', name: 'Bil: bränsle, skatt, service', category: 'transport', amount: 3_200, frequency: 'manad' },
      { id: 'e5', name: 'Försäkringar', category: 'forsakring', amount: 9_600, frequency: 'ar' },
      { id: 'e6', name: 'Förskola och aktiviteter', category: 'barn', amount: 2_300, frequency: 'manad' },
      { id: 'e7', name: 'Mobil, streaming', category: 'abonnemang', amount: 950, frequency: 'manad' },
      { id: 'e8', name: 'Semester', category: 'noje', amount: 30_000, frequency: 'ar' },
      { id: 'e9', name: 'Kläder', category: 'klader', amount: 1_500, frequency: 'manad' },
      { id: 'e10', name: 'Restaurang och fritid', category: 'noje', amount: 3_000, frequency: 'manad' },
      { id: 'e11', name: 'Tandvård, gym', category: 'halsa', amount: 600, frequency: 'manad' },
      { id: 'e12', name: 'Diverse', category: 'ovrigt', amount: 2_500, frequency: 'manad' },
    ],
    goals: [
      { id: 'g1', name: 'Buffert 6 månader', kind: 'sparande', targetAmount: 150_000, savedAmount: 85_000, deadline: '2027-12-31' },
      { id: 'g2', name: 'Nettoförmögenhet 3 mkr', kind: 'nettoformogenhet', targetAmount: 3_000_000, savedAmount: 0, deadline: '2030-12-31' },
      { id: 'g3', name: 'Bli av med CSN och billån', kind: 'skuldfri', targetAmount: 2_450_000, savedAmount: 0, startAmount: 2_625_000, deadline: '2029-06-30' },
    ],
  };
}
