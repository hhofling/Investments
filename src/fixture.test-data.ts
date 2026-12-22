import type { Household } from './types';
import { emptyHousehold } from './store';

/** Fast testdata – ändra inte, testerna räknar på exakta belopp. */
export function fixture(): Household {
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
