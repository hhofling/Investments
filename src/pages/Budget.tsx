import { CrudList } from '../components/CrudList';
import { monthly } from '../calc';
import { money } from '../format';
import {
  EXPENSE_CATEGORIES,
  FREQUENCIES,
  INCOME_CATEGORIES,
  type Expense,
  type FlowItem,
  type Household,
  type Income,
} from '../types';
import type { Column } from '../components/CrudList';

function cols<C extends string>(labels: Record<C, string>, c: string): Column<FlowItem<C>>[] {
  return [
    { label: 'Namn', render: (i) => i.name },
    { label: 'Kategori', render: (i) => labels[i.category] ?? i.category },
    { label: 'Belopp', align: 'right', render: (i) => `${money(i.amount, c)} ${i.frequency === 'manad' ? '/ mån' : i.frequency === 'kvartal' ? '/ kvartal' : '/ år'}` },
    { label: 'Per månad', align: 'right', render: (i) => money(monthly(i), c) },
  ];
}

function Total<C extends string>({ items, c }: { items: FlowItem<C>[]; c: string }) {
  if (items.length < 2) return undefined;
  const m = items.reduce((a, i) => a + monthly(i), 0);
  return (
    <tfoot>
      <tr>
        <td colSpan={3}>Summa (per år {money(m * 12, c)})</td>
        <td className="right">{money(m, c)}</td>
        <td />
      </tr>
    </tfoot>
  );
}

export function Budget({ h, setH }: { h: Household; setH: (h: Household) => void }) {
  const c = h.currency;
  return (
    <>
      <p className="muted lead">
        Lägg in hushållets återkommande intäkter och kostnader, så räknas de om till belopp per månad i resultaträkningen.
        Räntor på lån hämtas automatiskt från Skulder. Amortering är inte en kostnad, eftersom den minskar skulden och ökar ert egna kapital.
      </p>
      <CrudList<Income>
        title="Intäkter"
        addLabel="Ny intäkt"
        items={h.incomes}
        onChange={(incomes) => setH({ ...h, incomes })}
        defaults={() => ({ category: 'lon', frequency: 'manad' })}
        emptyText="Inga intäkter ännu. Börja med lön efter skatt för var och en i hushållet."
        fields={[
          { key: 'name', label: 'Namn', type: 'text', required: true, hint: 't.ex. "Lön Henrik"' },
          { key: 'category', label: 'Kategori', type: 'select', options: INCOME_CATEGORIES, required: true },
          { key: 'amount', label: `Belopp efter skatt (${c})`, type: 'number', required: true },
          { key: 'frequency', label: 'Hur ofta', type: 'select', options: FREQUENCIES, required: true },
        ]}
        columns={cols(INCOME_CATEGORIES, c)}
        footer={Total({ items: h.incomes, c })}
      />
      <CrudList<Expense>
        title="Kostnader"
        addLabel="Ny kostnad"
        items={h.expenses}
        onChange={(expenses) => setH({ ...h, expenses })}
        defaults={() => ({ category: 'mat', frequency: 'manad' })}
        emptyText="Inga kostnader ännu. Lägg in boende, mat, transport, försäkringar, abonnemang med mera. Lägg inte in räntor eller amortering här."
        fields={[
          { key: 'name', label: 'Namn', type: 'text', required: true },
          { key: 'category', label: 'Kategori', type: 'select', options: EXPENSE_CATEGORIES, required: true },
          { key: 'amount', label: `Belopp (${c})`, type: 'number', required: true },
          { key: 'frequency', label: 'Hur ofta', type: 'select', options: FREQUENCIES, required: true },
        ]}
        columns={cols(EXPENSE_CATEGORIES, c)}
        footer={Total({ items: h.expenses, c })}
      />
    </>
  );
}
