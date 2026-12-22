import { CrudList } from '../components/CrudList';
import { debtCosts, monthsToPayoff } from '../calc';
import { money } from '../format';
import { LIABILITY_CATEGORIES, type Household, type Liability } from '../types';

function payoffText(l: Liability): string {
  const m = monthsToPayoff(l);
  if (m === null) return 'Ingen amortering';
  if (m === 0) return 'Betald';
  const y = Math.floor(m / 12);
  const r = m % 12;
  return [y && `${y} år`, r && `${r} mån`].filter(Boolean).join(' ');
}

export function Liabilities({ h, setH }: { h: Household; setH: (h: Household) => void }) {
  const c = h.currency;
  const dc = debtCosts(h.liabilities);
  const assetOptions = Object.fromEntries(h.assets.map((a) => [a.id, a.name]));
  const total = h.liabilities.reduce((a, l) => a + l.balance, 0);

  return (
    <CrudList<Liability>
      title="Skulder"
      addLabel="Ny skuld"
      items={h.liabilities}
      onChange={(liabilities) => setH({ ...h, liabilities })}
      defaults={() => ({ category: 'bolan', interestRate: 0, monthlyAmortization: 0 })}
      emptyText="Inga skulder registrerade. Skuldfritt hushåll – eller dags att lägga in bolån, billån, CSN med mera."
      fields={[
        { key: 'name', label: 'Namn', type: 'text', required: true, hint: 't.ex. "Bolån SBAB"' },
        { key: 'category', label: 'Typ', type: 'select', options: LIABILITY_CATEGORIES, required: true },
        { key: 'balance', label: `Kvar att betala (${c})`, type: 'number', required: true },
        { key: 'interestRate', label: 'Ränta (% per år)', type: 'number', required: true },
        { key: 'monthlyAmortization', label: `Amortering per månad (${c})`, type: 'number', required: true },
        { key: 'securedBy', label: 'Säkerhet (tillgång)', type: 'select', options: assetOptions, hint: 'Koppla t.ex. bolånet till bostaden för att se belåningsgrad' },
      ]}
      columns={[
        { label: 'Namn', render: (l) => l.name },
        { label: 'Typ', render: (l) => LIABILITY_CATEGORIES[l.category] },
        { label: 'Ränta', align: 'right', render: (l) => `${l.interestRate.toLocaleString('sv-SE')} %` },
        { label: 'Ränta / mån', align: 'right', render: (l) => money((l.balance * l.interestRate) / 1200, c) },
        { label: 'Amortering / mån', align: 'right', render: (l) => money(l.monthlyAmortization, c) },
        { label: 'Avbetald om', align: 'right', render: payoffText },
        { label: 'Kvar', align: 'right', render: (l) => money(l.balance, c) },
      ]}
      footer={
        <tfoot>
          <tr>
            <td colSpan={3}>Summa</td>
            <td className="right">{money(dc.monthlyInterest, c)}</td>
            <td className="right">{money(dc.monthlyAmortization, c)}</td>
            <td />
            <td className="right">{money(total, c)}</td>
            <td />
          </tr>
        </tfoot>
      }
    />
  );
}
