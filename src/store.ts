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

/**
 * Exempeldata: en svensk familj med två vuxna och två barn i villa, med en bil och en sommarstuga.
 * Uppskattade nivåer för 2026, avrundade. Lönerna är efter skatt (100 000 och 80 000 kr före skatt, ca 32 % kommunalskatt).
 */
export function exampleHousehold(): Household {
  return {
    ...emptyHousehold(),
    name: 'Familjen AB',
    assets: [
      { id: 'a1', name: 'Villa', category: 'bostad', value: 4_200_000 },
      { id: 'a2', name: 'Sommarstuga', category: 'bostad', value: 1_300_000 },
      { id: 'a3', name: 'Bil (Volvo V60, 2021)', category: 'fordon', value: 190_000 },
      { id: 'a4', name: 'Lönekonto', category: 'bank', value: 25_000 },
      { id: 'a5', name: 'Buffertkonto', category: 'bank', value: 90_000 },
      { id: 'a6', name: 'Tjänstepension vuxen 1', category: 'pension', value: 520_000 },
      { id: 'a7', name: 'Tjänstepension vuxen 2', category: 'pension', value: 410_000 },
    ],
    liabilities: [
      { id: 'l1', name: 'Bolån villa', category: 'bolan', balance: 2_900_000, interestRate: 3.3, monthlyAmortization: 4_850, securedBy: 'a1' },
      { id: 'l2', name: 'Bolån sommarstuga', category: 'bolan', balance: 600_000, interestRate: 3.5, monthlyAmortization: 500, securedBy: 'a2' },
      { id: 'l3', name: 'Billån', category: 'billan', balance: 110_000, interestRate: 6.5, monthlyAmortization: 2_600, securedBy: 'a3' },
      { id: 'l4', name: 'CSN vuxen 1', category: 'csn', balance: 85_000, interestRate: 1.6, monthlyAmortization: 900 },
      { id: 'l5', name: 'CSN vuxen 2', category: 'csn', balance: 120_000, interestRate: 1.6, monthlyAmortization: 1_100 },
    ],
    investments: [
      { id: 'i1', name: 'Global indexfond', type: 'fond', account: 'ISK', costBasis: 185_000, marketValue: 238_000 },
      { id: 'i2', name: 'Sverige indexfond', type: 'fond', account: 'ISK', costBasis: 60_000, marketValue: 71_500 },
      { id: 'i3', name: 'Investmentbolag', type: 'aktie', account: 'ISK', costBasis: 40_000, marketValue: 46_200 },
      { id: 'i4', name: 'Barnens fondsparande', type: 'fond', account: 'ISK', costBasis: 36_000, marketValue: 44_800 },
      { id: 'i5', name: 'Räntefond (kort)', type: 'obligation', account: 'ISK', costBasis: 30_000, marketValue: 31_100 },
    ],
    incomes: [
      { id: 'n1', name: 'Lön vuxen 1', category: 'lon', amount: 63_500, frequency: 'manad' },
      { id: 'n2', name: 'Lön vuxen 2', category: 'lon', amount: 54_000, frequency: 'manad' },
      { id: 'n3', name: 'Barnbidrag (2 barn, inkl. flerbarnstillägg)', category: 'bidrag', amount: 2_650, frequency: 'manad' },
      { id: 'n4', name: 'Uthyrning sommarstuga (2 veckor)', category: 'sidoinkomst', amount: 16_000, frequency: 'ar' },
      { id: 'n5', name: 'Utdelningar', category: 'kapital', amount: 3_500, frequency: 'ar' },
    ],
    expenses: [
      // Villa
      { id: 'e1', name: 'Villa: el och uppvärmning', category: 'boende', amount: 1_900, frequency: 'manad' },
      { id: 'e2', name: 'Villa: vatten, avlopp, sophämtning', category: 'boende', amount: 1_150, frequency: 'manad' },
      { id: 'e3', name: 'Villa: fastighetsavgift', category: 'boende', amount: 10_400, frequency: 'ar' },
      { id: 'e4', name: 'Villa: underhåll och reparationer', category: 'boende', amount: 30_000, frequency: 'ar' },
      { id: 'e5', name: 'Villa: sotning och övrigt', category: 'boende', amount: 1_500, frequency: 'ar' },
      { id: 'e6', name: 'Bredband', category: 'abonnemang', amount: 450, frequency: 'manad' },
      // Sommarstuga
      { id: 'e7', name: 'Stuga: el', category: 'boende', amount: 600, frequency: 'manad' },
      { id: 'e8', name: 'Stuga: fastighetsavgift', category: 'boende', amount: 7_300, frequency: 'ar' },
      { id: 'e9', name: 'Stuga: vägförening, sopor, vatten', category: 'boende', amount: 4_500, frequency: 'ar' },
      { id: 'e10', name: 'Stuga: underhåll', category: 'boende', amount: 12_000, frequency: 'ar' },
      // Försäkringar
      { id: 'e11', name: 'Villahemförsäkring', category: 'forsakring', amount: 6_200, frequency: 'ar' },
      { id: 'e12', name: 'Fritidshusförsäkring', category: 'forsakring', amount: 2_900, frequency: 'ar' },
      { id: 'e13', name: 'Barnförsäkringar (2 st)', category: 'forsakring', amount: 3_600, frequency: 'ar' },
      { id: 'e14', name: 'Bilförsäkring', category: 'forsakring', amount: 6_000, frequency: 'ar' },
      // Bil och transport
      { id: 'e15', name: 'Bil: bränsle', category: 'transport', amount: 1_800, frequency: 'manad' },
      { id: 'e16', name: 'Bil: fordonsskatt', category: 'transport', amount: 1_900, frequency: 'ar' },
      { id: 'e17', name: 'Bil: service, däck, besiktning', category: 'transport', amount: 7_000, frequency: 'ar' },
      { id: 'e18', name: 'Kollektivtrafik', category: 'transport', amount: 1_000, frequency: 'manad' },
      // Vardag
      { id: 'e19', name: 'Mat och hushållsartiklar', category: 'mat', amount: 12_500, frequency: 'manad' },
      { id: 'e20', name: 'Luncher ute', category: 'mat', amount: 1_200, frequency: 'manad' },
      { id: 'e21', name: 'Barn: fritids och förskola', category: 'barn', amount: 1_800, frequency: 'manad' },
      { id: 'e22', name: 'Barn: aktiviteter och fickpengar', category: 'barn', amount: 1_200, frequency: 'manad' },
      { id: 'e23', name: 'Kläder och skor', category: 'klader', amount: 1_800, frequency: 'manad' },
      { id: 'e24', name: 'Mobilabonnemang (4 st)', category: 'abonnemang', amount: 800, frequency: 'manad' },
      { id: 'e25', name: 'Streaming och tidningar', category: 'abonnemang', amount: 450, frequency: 'manad' },
      { id: 'e26', name: 'Gym', category: 'halsa', amount: 700, frequency: 'manad' },
      { id: 'e27', name: 'Tandvård och vård', category: 'halsa', amount: 5_000, frequency: 'ar' },
      { id: 'e28', name: 'Restaurang och nöje', category: 'noje', amount: 2_000, frequency: 'manad' },
      { id: 'e29', name: 'Semesterresa', category: 'noje', amount: 35_000, frequency: 'ar' },
      { id: 'e30', name: 'Julklappar, presenter, kalas', category: 'ovrigt', amount: 9_000, frequency: 'ar' },
      { id: 'e31', name: 'Diverse', category: 'ovrigt', amount: 1_200, frequency: 'manad' },
    ],
    goals: [
      { id: 'g1', name: 'Buffert: 3 månaders utgifter', kind: 'sparande', targetAmount: 150_000, savedAmount: 90_000, deadline: '2027-12-31' },
      { id: 'g2', name: 'Nettoförmögenhet 5 miljoner', kind: 'nettoformogenhet', targetAmount: 5_000_000, savedAmount: 0, deadline: '2031-12-31' },
      { id: 'g3', name: 'Bli av med billån och CSN', kind: 'skuldfri', targetAmount: 3_500_000, savedAmount: 0, startAmount: 3_815_000, deadline: '2030-12-31' },
      { id: 'g4', name: 'Ny bil kontant', kind: 'sparande', targetAmount: 250_000, savedAmount: 0, deadline: '2030-06-30' },
    ],
  };
}
