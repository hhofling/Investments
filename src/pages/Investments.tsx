import { CrudList } from '../components/CrudList';
import { Bars } from '../components/Bars';
import { investmentSummary } from '../calc';
import { money, pct } from '../format';
import { ACCOUNT_TYPES, INVESTMENT_TYPES, type Household, type Investment } from '../types';

export function Investments({ h, setH }: { h: Household; setH: (h: Household) => void }) {
  const c = h.currency;
  const s = investmentSummary(h.investments);
  const gain = (i: Investment) => i.marketValue - i.costBasis;

  return (
    <>
      <CrudList<Investment>
        title="Investeringar"
        addLabel="Nytt innehav"
        items={h.investments}
        onChange={(investments) => setH({ ...h, investments })}
        defaults={() => ({ type: 'fond', account: 'ISK' })}
        emptyText="Inga innehav ännu. Lägg in fonder, aktier och andra värdepapper – de räknas som omsättningstillgångar i balansräkningen."
        fields={[
          { key: 'name', label: 'Namn', type: 'text', required: true },
          { key: 'type', label: 'Typ', type: 'select', options: INVESTMENT_TYPES, required: true },
          { key: 'account', label: 'Konto', type: 'select', options: ACCOUNT_TYPES, required: true },
          { key: 'costBasis', label: `Investerat belopp (${c})`, type: 'number', required: true, hint: 'Vad du totalt har betalat (anskaffningsvärde)' },
          { key: 'marketValue', label: `Värde idag (${c})`, type: 'number', required: true },
        ]}
        columns={[
          { label: 'Namn', render: (i) => i.name },
          { label: 'Typ', render: (i) => INVESTMENT_TYPES[i.type] },
          { label: 'Konto', render: (i) => i.account },
          { label: 'Investerat', align: 'right', render: (i) => money(i.costBasis, c) },
          { label: 'Värde', align: 'right', render: (i) => money(i.marketValue, c) },
          {
            label: 'Utveckling',
            align: 'right',
            render: (i) => (
              <span className={gain(i) >= 0 ? 'pos' : 'neg'}>
                {gain(i) >= 0 ? '+' : ''}
                {money(gain(i), c)} ({pct(i.costBasis > 0 ? gain(i) / i.costBasis : null)})
              </span>
            ),
          },
        ]}
        footer={
          h.investments.length > 1 ? (
            <tfoot>
              <tr>
                <td colSpan={3}>Summa</td>
                <td className="right">{money(s.costBasis, c)}</td>
                <td className="right">{money(s.marketValue, c)}</td>
                <td className={`right ${s.gain >= 0 ? 'pos' : 'neg'}`}>
                  {s.gain >= 0 ? '+' : ''}
                  {money(s.gain, c)} ({pct(s.returnPct)})
                </td>
                <td />
              </tr>
            </tfoot>
          ) : undefined
        }
      />
      {s.marketValue > 0 && (
        <div className="grid2">
          <section className="card">
            <h2>Per typ</h2>
            <Bars rows={s.byType.map((r) => ({ ...r, label: INVESTMENT_TYPES[r.label as Investment['type']] ?? r.label }))} currency={c} />
          </section>
          <section className="card">
            <h2>Per konto</h2>
            <Bars rows={s.byAccount.map((r) => ({ ...r, label: ACCOUNT_TYPES[r.label as Investment['account']] ?? r.label }))} currency={c} />
          </section>
        </div>
      )}
    </>
  );
}
