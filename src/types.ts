export type AssetCategory = 'bostad' | 'fordon' | 'bank' | 'pension' | 'ovrigt';
export type LiabilityCategory = 'bolan' | 'billan' | 'csn' | 'privatlan' | 'kredit' | 'ovrigt';
export type InvestmentType = 'aktie' | 'fond' | 'etf' | 'obligation' | 'krypto' | 'ovrigt';
export type AccountType = 'ISK' | 'KF' | 'AF' | 'Pension' | 'Annat';
export type GoalKind = 'sparande' | 'nettoformogenhet' | 'skuldfri';

export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  value: number;
  note?: string;
}

export interface Liability {
  id: string;
  name: string;
  category: LiabilityCategory;
  balance: number;
  /** Årsränta i procent, t.ex. 3.5 */
  interestRate: number;
  /** Amortering per månad i SEK */
  monthlyAmortization: number;
  /** Valfri koppling till en tillgång (t.ex. bolån -> bostad) */
  securedBy?: string;
}

export interface Investment {
  id: string;
  name: string;
  type: InvestmentType;
  account: AccountType;
  /** Totalt anskaffningsvärde (GAV × antal) */
  costBasis: number;
  /** Nuvarande marknadsvärde */
  marketValue: number;
}

export interface Goal {
  id: string;
  name: string;
  kind: GoalKind;
  targetAmount: number;
  /** Bara för kind = 'sparande': hur mycket som är sparat hittills */
  savedAmount: number;
  /** Bara för kind = 'skuldfri': skuldernas storlek när målet sattes */
  startAmount?: number;
  /** ISO-datum, YYYY-MM-DD */
  deadline: string;
}

export type IncomeCategory = 'lon' | 'bidrag' | 'pension' | 'kapital' | 'sidoinkomst' | 'ovrigt';
export type ExpenseCategory =
  | 'boende' | 'mat' | 'transport' | 'forsakring' | 'barn' | 'halsa' | 'abonnemang' | 'noje' | 'klader' | 'ovrigt';
export type Frequency = 'manad' | 'kvartal' | 'ar';

/** En återkommande intäkt eller kostnad. Belopp efter skatt. */
export interface FlowItem<C extends string> {
  id: string;
  name: string;
  category: C;
  amount: number;
  frequency: Frequency;
}
export type Income = FlowItem<IncomeCategory>;
export type Expense = FlowItem<ExpenseCategory>;

export interface Snapshot {
  /** ISO-datum, YYYY-MM-DD */
  date: string;
  assets: number;
  liabilities: number;
  equity: number;
}

export interface Household {
  name: string;
  currency: string;
  assets: Asset[];
  liabilities: Liability[];
  investments: Investment[];
  goals: Goal[];
  incomes: Income[];
  expenses: Expense[];
  snapshots: Snapshot[];
}

export const ASSET_CATEGORIES: Record<AssetCategory, string> = {
  bostad: 'Bostad',
  fordon: 'Fordon',
  bank: 'Bankkonto / kontanter',
  pension: 'Pension',
  ovrigt: 'Övrigt',
};

export const LIABILITY_CATEGORIES: Record<LiabilityCategory, string> = {
  bolan: 'Bolån',
  billan: 'Billån',
  csn: 'CSN',
  privatlan: 'Privatlån',
  kredit: 'Kreditkort / konto',
  ovrigt: 'Övrigt',
};

export const INVESTMENT_TYPES: Record<InvestmentType, string> = {
  aktie: 'Aktie',
  fond: 'Fond',
  etf: 'ETF',
  obligation: 'Obligation / ränta',
  krypto: 'Krypto',
  ovrigt: 'Övrigt',
};

export const ACCOUNT_TYPES: Record<AccountType, string> = {
  ISK: 'ISK',
  KF: 'Kapitalförsäkring',
  AF: 'Aktie- och fondkonto',
  Pension: 'Pensionskonto',
  Annat: 'Annat',
};

export const GOAL_KINDS: Record<GoalKind, string> = {
  sparande: 'Spara till något',
  nettoformogenhet: 'Nå en nettoförmögenhet',
  skuldfri: 'Minska skulderna till',
};

export const INCOME_CATEGORIES: Record<IncomeCategory, string> = {
  lon: 'Lön (efter skatt)',
  bidrag: 'Barnbidrag / bidrag',
  pension: 'Pension',
  kapital: 'Utdelning / ränteintäkt',
  sidoinkomst: 'Sidoinkomst',
  ovrigt: 'Övrigt',
};

export const EXPENSE_CATEGORIES: Record<ExpenseCategory, string> = {
  boende: 'Boende (avgift, el, drift)',
  mat: 'Mat och hushåll',
  transport: 'Transport / bil',
  forsakring: 'Försäkringar',
  barn: 'Barn',
  halsa: 'Hälsa',
  abonnemang: 'Abonnemang',
  noje: 'Nöje och resor',
  klader: 'Kläder',
  ovrigt: 'Övrigt',
};

export const FREQUENCIES: Record<Frequency, string> = {
  manad: 'Per månad',
  kvartal: 'Per kvartal',
  ar: 'Per år',
};

/** Anläggningstillgångar i balansräkningen; resten räknas som omsättningstillgångar. */
export const FIXED_ASSET_CATEGORIES: AssetCategory[] = ['bostad', 'fordon', 'pension'];
