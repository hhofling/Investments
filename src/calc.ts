import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Expense,
  type FlowItem,
  type Frequency,
  type Income,
} from './types';
import {
  ASSET_CATEGORIES,
  FIXED_ASSET_CATEGORIES,
  LIABILITY_CATEGORIES,
  type Goal,
  type Household,
  type Investment,
  type Liability,
} from './types';

const sum = (xs: number[]) => xs.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);

export interface BalanceLine {
  label: string;
  amount: number;
}

export interface BalanceSheet {
  fixedAssets: BalanceLine[];
  currentAssets: BalanceLine[];
  totalFixedAssets: number;
  totalCurrentAssets: number;
  totalAssets: number;
  longTermLiabilities: BalanceLine[];
  shortTermLiabilities: BalanceLine[];
  totalLiabilities: number;
  equity: number;
  /** Eget kapital / totala tillgångar, 0–1. null om inga tillgångar. */
  solidity: number | null;
  /** Skulder / eget kapital. null om eget kapital <= 0. */
  debtToEquity: number | null;
}

const SHORT_TERM: Liability['category'][] = ['kredit'];

export function investmentsTotal(investments: Investment[]): number {
  return sum(investments.map((i) => i.marketValue));
}

export function balanceSheet(h: Household): BalanceSheet {
  const byAssetCat = (fixed: boolean): BalanceLine[] =>
    (Object.keys(ASSET_CATEGORIES) as (keyof typeof ASSET_CATEGORIES)[])
      .filter((c) => FIXED_ASSET_CATEGORIES.includes(c) === fixed)
      .map((c) => ({
        label: ASSET_CATEGORIES[c],
        amount: sum(h.assets.filter((a) => a.category === c).map((a) => a.value)),
      }))
      .filter((l) => l.amount !== 0);

  const fixedAssets = byAssetCat(true);
  const currentAssets = byAssetCat(false);
  const inv = investmentsTotal(h.investments);
  if (inv !== 0) currentAssets.unshift({ label: 'Investeringar (värdepapper)', amount: inv });

  const byLiabCat = (short: boolean): BalanceLine[] =>
    (Object.keys(LIABILITY_CATEGORIES) as (keyof typeof LIABILITY_CATEGORIES)[])
      .filter((c) => SHORT_TERM.includes(c) === short)
      .map((c) => ({
        label: LIABILITY_CATEGORIES[c],
        amount: sum(h.liabilities.filter((l) => l.category === c).map((l) => l.balance)),
      }))
      .filter((l) => l.amount !== 0);

  const longTermLiabilities = byLiabCat(false);
  const shortTermLiabilities = byLiabCat(true);

  const totalFixedAssets = sum(fixedAssets.map((l) => l.amount));
  const totalCurrentAssets = sum(currentAssets.map((l) => l.amount));
  const totalAssets = totalFixedAssets + totalCurrentAssets;
  const totalLiabilities = sum([...longTermLiabilities, ...shortTermLiabilities].map((l) => l.amount));
  const equity = totalAssets - totalLiabilities;

  return {
    fixedAssets,
    currentAssets,
    totalFixedAssets,
    totalCurrentAssets,
    totalAssets,
    longTermLiabilities,
    shortTermLiabilities,
    totalLiabilities,
    equity,
    solidity: totalAssets > 0 ? equity / totalAssets : null,
    debtToEquity: equity > 0 ? totalLiabilities / equity : null,
  };
}

export interface DebtCosts {
  monthlyInterest: number;
  monthlyAmortization: number;
  monthlyTotal: number;
  /** Viktad genomsnittlig ränta i procent */
  averageRate: number | null;
}

export function debtCosts(liabilities: Liability[]): DebtCosts {
  const total = sum(liabilities.map((l) => l.balance));
  const monthlyInterest = sum(liabilities.map((l) => (l.balance * l.interestRate) / 100 / 12));
  const monthlyAmortization = sum(liabilities.map((l) => Math.min(l.monthlyAmortization, l.balance)));
  return {
    monthlyInterest,
    monthlyAmortization,
    monthlyTotal: monthlyInterest + monthlyAmortization,
    averageRate: total > 0 ? sum(liabilities.map((l) => l.balance * l.interestRate)) / total : null,
  };
}

/** Belåningsgrad för en tillgång: summan av lån som är säkrade mot den / dess värde. */
export function loanToValue(h: Household, assetId: string): number | null {
  const asset = h.assets.find((a) => a.id === assetId);
  if (!asset || asset.value <= 0) return null;
  const loans = sum(h.liabilities.filter((l) => l.securedBy === assetId).map((l) => l.balance));
  return loans / asset.value;
}

/** Månader tills ett lån är avbetalt med nuvarande amortering (null om ingen amortering). */
export function monthsToPayoff(l: Liability): number | null {
  if (l.balance <= 0) return 0;
  if (l.monthlyAmortization <= 0) return null;
  return Math.ceil(l.balance / l.monthlyAmortization);
}

export interface InvestmentSummary {
  costBasis: number;
  marketValue: number;
  gain: number;
  /** Avkastning i andel, t.ex. 0.12 = 12 % */
  returnPct: number | null;
  byType: BalanceLine[];
  byAccount: BalanceLine[];
}

export function investmentSummary(investments: Investment[]): InvestmentSummary {
  const costBasis = sum(investments.map((i) => i.costBasis));
  const marketValue = investmentsTotal(investments);
  const group = (key: (i: Investment) => string): BalanceLine[] => {
    const m = new Map<string, number>();
    for (const i of investments) m.set(key(i), (m.get(key(i)) ?? 0) + i.marketValue);
    return [...m.entries()].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount);
  };
  return {
    costBasis,
    marketValue,
    gain: marketValue - costBasis,
    returnPct: costBasis > 0 ? (marketValue - costBasis) / costBasis : null,
    byType: group((i) => i.type),
    byAccount: group((i) => i.account),
  };
}

export interface GoalProgress {
  current: number;
  /** 0–1 */
  progress: number;
  remaining: number;
  monthsLeft: number;
  /** Vad som behöver sparas/amorteras per månad för att nå målet i tid */
  monthlyNeeded: number | null;
  reached: boolean;
}

export function monthsBetween(from: Date, toIso: string): number {
  const to = new Date(toIso + 'T00:00:00');
  if (Number.isNaN(to.getTime())) return 0;
  const m = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  return Math.max(0, m);
}

export function goalProgress(goal: Goal, h: Household, today: Date = new Date()): GoalProgress {
  const bs = balanceSheet(h);
  const monthsLeft = monthsBetween(today, goal.deadline);
  let current: number;
  let progress: number;
  let remaining: number;

  if (goal.kind === 'skuldfri') {
    // Mål: få ner skulderna till targetAmount (0 = helt skuldfri).
    current = bs.totalLiabilities;
    remaining = Math.max(0, current - goal.targetAmount);
    const start = Math.max(current, goal.startAmount ?? current);
    const span = start - goal.targetAmount;
    progress = span > 0 ? 1 - remaining / span : remaining === 0 ? 1 : 0;
  } else {
    current = goal.kind === 'nettoformogenhet' ? bs.equity : goal.savedAmount;
    remaining = Math.max(0, goal.targetAmount - current);
    progress = goal.targetAmount > 0 ? current / goal.targetAmount : 1;
  }

  progress = Math.min(1, Math.max(0, progress));
  const reached = remaining <= 0;
  return {
    current,
    progress,
    remaining,
    monthsLeft,
    monthlyNeeded: reached ? 0 : monthsLeft > 0 ? remaining / monthsLeft : null,
    reached,
  };
}

// ---------- Resultaträkning ----------


const PER_MONTH: Record<Frequency, number> = { manad: 1, kvartal: 1 / 3, ar: 1 / 12 };

export function monthly(item: Pick<FlowItem<string>, 'amount' | 'frequency'>): number {
  return (Number.isFinite(item.amount) ? item.amount : 0) * (PER_MONTH[item.frequency] ?? 1);
}

/** Skattereduktion för ränteutgifter: 30 % upp till 100 000 kr/år, 21 % på resten (per år). */
export function interestDeductionYearly(yearlyInterest: number): number {
  if (yearlyInterest <= 0) return 0;
  return Math.min(yearlyInterest, 100_000) * 0.3 + Math.max(0, yearlyInterest - 100_000) * 0.21;
}

export interface IncomeStatement {
  /** Alla belopp per månad */
  revenue: BalanceLine[];
  totalRevenue: number;
  operatingCosts: BalanceLine[];
  totalOperatingCosts: number;
  operatingResult: number;
  financialIncome: number;
  interestCost: number;
  interestDeduction: number;
  netFinancial: number;
  /** Resultat = månadens sparande (ökning av eget kapital före värdeförändringar) */
  result: number;
  amortization: number;
  /** Kvar i plånboken efter amortering */
  freeCashFlow: number;
  /** Resultat / alla intäkter */
  savingsRate: number | null;
  /** Boendekostnad (drift + ränta efter avdrag) / intäkter */
  housingShare: number | null;
  /** Hur många månaders utgifter (inkl. ränta och amortering) som täcks av bankkonton */
  bufferMonths: number | null;
}

function groupFlows<C extends string>(items: FlowItem<C>[], labels: Record<C, string>, skip: C[] = []): BalanceLine[] {
  return (Object.keys(labels) as C[])
    .filter((c) => !skip.includes(c))
    .map((c) => ({ label: labels[c], amount: sum(items.filter((i) => i.category === c).map(monthly)) }))
    .filter((l) => l.amount !== 0);
}

export function incomeStatement(h: Household): IncomeStatement {
  const incomes: Income[] = h.incomes ?? [];
  const expenses: Expense[] = h.expenses ?? [];
  const revenue = groupFlows(incomes, INCOME_CATEGORIES, ['kapital']);
  const totalRevenue = sum(revenue.map((l) => l.amount));
  const operatingCosts = groupFlows(expenses, EXPENSE_CATEGORIES);
  const totalOperatingCosts = sum(operatingCosts.map((l) => l.amount));
  const operatingResult = totalRevenue - totalOperatingCosts;

  const financialIncome = sum(incomes.filter((i) => i.category === 'kapital').map(monthly));
  const dc = debtCosts(h.liabilities);
  const interestCost = dc.monthlyInterest;
  const interestDeduction = interestDeductionYearly(interestCost * 12) / 12;
  const netFinancial = financialIncome - interestCost + interestDeduction;
  const result = operatingResult + netFinancial;
  const allIncome = totalRevenue + financialIncome;

  const housingOps = sum(expenses.filter((e) => e.category === 'boende').map(monthly));
  const housingLoanIds = new Set(h.assets.filter((a) => a.category === 'bostad').map((a) => a.id));
  const housingInterest = sum(
    h.liabilities
      .filter((l) => l.category === 'bolan' || (l.securedBy && housingLoanIds.has(l.securedBy)))
      .map((l) => (l.balance * l.interestRate) / 1200),
  );
  const housingNet = housingOps + housingInterest * (interestCost > 0 ? 1 - interestDeduction / interestCost : 1);

  const cash = sum(h.assets.filter((a) => a.category === 'bank').map((a) => a.value));
  const monthlyOutflow = totalOperatingCosts + interestCost - interestDeduction + dc.monthlyAmortization;

  return {
    revenue,
    totalRevenue,
    operatingCosts,
    totalOperatingCosts,
    operatingResult,
    financialIncome,
    interestCost,
    interestDeduction,
    netFinancial,
    result,
    amortization: dc.monthlyAmortization,
    freeCashFlow: result - dc.monthlyAmortization,
    savingsRate: allIncome > 0 ? result / allIncome : null,
    housingShare: allIncome > 0 ? housingNet / allIncome : null,
    bufferMonths: monthlyOutflow > 0 ? cash / monthlyOutflow : null,
  };
}
