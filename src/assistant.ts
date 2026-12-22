import {
  ACCOUNT_TYPES,
  ASSET_CATEGORIES,
  EXPENSE_CATEGORIES,
  FREQUENCIES,
  GOAL_KINDS,
  INCOME_CATEGORIES,
  INVESTMENT_TYPES,
  LIABILITY_CATEGORIES,
  type Household,
} from './types';
import { uid } from './format';

/** Listorna i hushållet som assistenten får ändra. */
export const LISTS = ['assets', 'liabilities', 'investments', 'incomes', 'expenses', 'goals'] as const;
export type ListName = (typeof LISTS)[number];

export const LIST_LABELS: Record<ListName, string> = {
  assets: 'Tillgång',
  liabilities: 'Skuld',
  investments: 'Investering',
  incomes: 'Intäkt',
  expenses: 'Kostnad',
  goals: 'Mål',
};

type FieldSpec = { type: 'string' | 'number' | 'date'; enum?: Record<string, string>; optional?: boolean; label: string };

/** Fält per lista: används både i prompten, för att kontrollera svaret och för att visa inputfält. */
export const SCHEMA: Record<ListName, Record<string, FieldSpec>> = {
  assets: {
    name: { type: 'string', label: 'Namn' },
    category: { type: 'string', enum: ASSET_CATEGORIES, label: 'Kategori' },
    value: { type: 'number', label: 'Värde' },
    note: { type: 'string', optional: true, label: 'Anteckning' },
  },
  liabilities: {
    name: { type: 'string', label: 'Namn' },
    category: { type: 'string', enum: LIABILITY_CATEGORIES, label: 'Typ' },
    balance: { type: 'number', label: 'Kvar att betala' },
    interestRate: { type: 'number', label: 'Ränta %' },
    monthlyAmortization: { type: 'number', label: 'Amortering / mån' },
    securedBy: { type: 'string', optional: true, label: 'Säkerhet (tillgångens id)' },
  },
  investments: {
    name: { type: 'string', label: 'Namn' },
    type: { type: 'string', enum: INVESTMENT_TYPES, label: 'Typ' },
    account: { type: 'string', enum: ACCOUNT_TYPES, label: 'Konto' },
    costBasis: { type: 'number', label: 'Investerat' },
    marketValue: { type: 'number', label: 'Värde idag' },
  },
  incomes: {
    name: { type: 'string', label: 'Namn' },
    category: { type: 'string', enum: INCOME_CATEGORIES, label: 'Kategori' },
    amount: { type: 'number', label: 'Belopp (efter skatt)' },
    frequency: { type: 'string', enum: FREQUENCIES, label: 'Hur ofta' },
  },
  expenses: {
    name: { type: 'string', label: 'Namn' },
    category: { type: 'string', enum: EXPENSE_CATEGORIES, label: 'Kategori' },
    amount: { type: 'number', label: 'Belopp' },
    frequency: { type: 'string', enum: FREQUENCIES, label: 'Hur ofta' },
  },
  goals: {
    name: { type: 'string', label: 'Namn' },
    kind: { type: 'string', enum: GOAL_KINDS, label: 'Typ av mål' },
    targetAmount: { type: 'number', label: 'Målbelopp' },
    savedAmount: { type: 'number', label: 'Sparat hittills' },
    deadline: { type: 'date', label: 'Klart senast' },
  },
};

export type Change =
  | { action: 'upsert'; list: ListName; item: Record<string, unknown> & { id?: string } }
  | { action: 'delete'; list: ListName; id: string }
  | { action: 'rename'; value: string };

export interface AssistantReply {
  reply: string;
  changes: Change[];
}

function schemaText(): string {
  return LISTS.map((l) => {
    const f = Object.entries(SCHEMA[l])
      .map(([k, s]) => `${k}${s.optional ? '?' : ''}: ${s.enum ? Object.keys(s.enum).map((v) => `"${v}"`).join('|') : s.type === 'date' ? '"YYYY-MM-DD"' : s.type}`)
      .join(', ');
    return `- ${l}: { id, ${f} }`;
  }).join('\n');
}

export function buildRules(h: Household, today: string): string {
  return `Du är ekonomiassistenten i appen "Hushållet AB", som behandlar ett hushålls ekonomi som ett företag. Svara alltid på svenska, kort och vänligt.

Användaren ber dig ändra, lägga till eller ta bort poster, eller ställer frågor om sin ekonomi. Du ändrar ingenting själv: du föreslår ändringar som användaren granskar i inputfält och sparar.

Datamodell (belopp i ${h.currency}; intäkter är efter skatt; frequency: manad|kvartal|ar; interestRate är årsränta i procent):
${schemaText()}

Regler:
- För att ändra en befintlig post: action "upsert" med postens befintliga id och HELA posten med de nya värdena.
- För en ny post: action "upsert" utan id.
- För att ta bort: action "delete" med list och id.
- För att byta namn på hushållet: action "rename" med value.
- Hitta rätt post genom namnet i datan nedan. Om det är oklart vilken post som avses, fråga i reply och föreslå inga ändringar.
- Om användaren anger lön före skatt, räkna om till ungefärlig nettolön (cirka 32 % kommunalskatt, statlig skatt 20 % på månadsinkomst över ungefär 55 000 kr, jobbskatteavdrag) och säg i reply att det är en uppskattning.
- Räntor och amortering hör till skulder (liabilities), inte till kostnader.
- Svara på frågor utifrån datan. Hitta inte på siffror som inte finns.

Svara ENDAST med JSON på formen:
{"reply": "text till användaren", "changes": [ ... ]}
Exempel: {"reply":"Jag höjer elen för villan till 2 500 kr/mån.","changes":[{"action":"upsert","list":"expenses","item":{"id":"e1","name":"Villa: el och uppvärmning","category":"boende","amount":2500,"frequency":"manad"}}]}

Dagens datum: ${today}.

Hushållets nuvarande data:
${JSON.stringify({ name: h.name, assets: h.assets, liabilities: h.liabilities, investments: h.investments, incomes: h.incomes, expenses: h.expenses, goals: h.goals })}`;
}

const isList = (x: unknown): x is ListName => typeof x === 'string' && (LISTS as readonly string[]).includes(x);

/** Rensar en post från Claude så att den passar datamodellen. Returnerar null om den inte går att använda. */
export function sanitizeItem(list: ListName, raw: Record<string, unknown>, existing?: Record<string, unknown>) {
  const out: Record<string, unknown> = { ...(existing ?? {}) };
  for (const [k, spec] of Object.entries(SCHEMA[list])) {
    const v = raw[k];
    if (v === undefined || v === null || v === '') continue;
    if (spec.type === 'number') {
      const n = typeof v === 'number' ? v : Number(String(v).replace(/\s/g, '').replace(',', '.'));
      if (Number.isFinite(n)) out[k] = n;
    } else if (spec.enum) {
      if (typeof v === 'string' && v in spec.enum) out[k] = v;
    } else if (spec.type === 'date') {
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) out[k] = v;
    } else {
      out[k] = String(v).slice(0, 200);
    }
  }
  // Standardvärden för nya poster
  for (const [k, spec] of Object.entries(SCHEMA[list])) {
    if (out[k] !== undefined || spec.optional) continue;
    if (spec.enum) out[k] = 'ovrigt' in spec.enum ? 'ovrigt' : Object.keys(spec.enum)[0];
    else if (spec.type === 'number') out[k] = 0;
    else if (spec.type === 'date') out[k] = `${new Date().getFullYear() + 1}-12-31`;
    else return null; // namn saknas
  }
  return out;
}

/** Kontrollerar Claudes svar och tar bara med ändringar som går att genomföra. */
export function parseReply(raw: unknown, h: Household): AssistantReply {
  const r = (raw ?? {}) as { reply?: unknown; changes?: unknown };
  const reply = typeof r.reply === 'string' ? r.reply : '';
  const changes: Change[] = [];
  for (const c of Array.isArray(r.changes) ? r.changes : []) {
    if (!c || typeof c !== 'object') continue;
    const ch = c as Record<string, unknown>;
    if (ch.action === 'rename' && typeof ch.value === 'string' && ch.value.trim()) {
      changes.push({ action: 'rename', value: ch.value.trim().slice(0, 80) });
    } else if (ch.action === 'delete' && isList(ch.list) && typeof ch.id === 'string') {
      if ((h[ch.list] as { id: string }[]).some((i) => i.id === ch.id)) changes.push({ action: 'delete', list: ch.list, id: ch.id });
    } else if (ch.action === 'upsert' && isList(ch.list) && ch.item && typeof ch.item === 'object') {
      const item = ch.item as Record<string, unknown>;
      const id = typeof item.id === 'string' ? item.id : undefined;
      const existing = id ? (h[ch.list] as unknown as Record<string, unknown>[]).find((i) => i.id === id) : undefined;
      const clean = sanitizeItem(ch.list, item, existing);
      if (clean) changes.push({ action: 'upsert', list: ch.list, item: { ...clean, ...(existing ? { id } : {}) } });
    }
  }
  return { reply, changes };
}

/** Genomför ändringarna och returnerar ett nytt hushåll. */
export function applyChanges(h: Household, changes: Change[]): Household {
  let next: Household = { ...h };
  for (const c of changes) {
    if (c.action === 'rename') next = { ...next, name: c.value };
    else if (c.action === 'delete') {
      next = { ...next, [c.list]: (next[c.list] as { id: string }[]).filter((i) => i.id !== c.id) };
    } else {
      const list = next[c.list] as unknown as Record<string, unknown>[];
      const id = typeof c.item.id === 'string' ? c.item.id : undefined;
      if (id && list.some((i) => i.id === id)) {
        next = { ...next, [c.list]: list.map((i) => (i.id === id ? { ...c.item } : i)) };
      } else {
        const item: Record<string, unknown> = { ...c.item, id: uid() };
        if (c.list === 'goals' && item.kind === 'skuldfri' && item.startAmount === undefined) {
          item.startAmount = next.liabilities.reduce((a, l) => a + l.balance, 0);
        }
        next = { ...next, [c.list]: [...list, item] };
      }
    }
  }
  return next;
}
