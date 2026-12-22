import { CrudList } from '../components/CrudList';
import { Bars } from '../components/Bars';
import { balanceSheet, loanToValue } from '../calc';
import { money, pct } from '../format';
import { ASSET_CATEGORIES, type Asset, type Household } from '../types';

export function Assets({ h, setH }: { h: Household; setH: (h: Household) => void }) {
  const c = h.currency;
  const bs = balanceSheet(h);
  return (
    <>
      <CrudList<Asset>
        title="Tillgångar"
        addLabel="Ny tillgång"
        items={h.assets}
        onChange={(assets) => setH({ ...h, assets })}
        defaults={() => ({ category: 'bank' })}
        emptyText="Inga tillgångar ännu. Lägg till t.ex. bostad, bil, bankkonton och pension. Värdepapper läggs under Investeringar."
        fields={[
          { key: 'name', label: 'Namn', type: 'text', required: true },
          { key: 'category', label: 'Kategori', type: 'select', options: ASSET_CATEGORIES, required: true },
          { key: 'value', label: `Värde (${c})`, type: 'number', required: true, hint: 'Uppskattat marknadsvärde idag' },
          { key: 'note', label: 'Anteckning', type: 'text' },
        ]}
        columns={[
          { label: 'Namn', render: (a) => <>{a.name}{a.note && <div className="muted small">{a.note}</div>}</> },
          { label: 'Kategori', render: (a) => ASSET_CATEGORIES[a.category] },
          { label: 'Belåningsgrad', align: 'right', render: (a) => (h.liabilities.some((l) => l.securedBy === a.id) ? pct(loanToValue(h, a.id)) : '–') },
          { label: 'Värde', align: 'right', render: (a) => money(a.value, c) },
        ]}
      />
      {bs.totalAssets > 0 && (
        <section className="card">
          <h2>Fördelning (inkl. investeringar)</h2>
          <Bars rows={[...bs.fixedAssets, ...bs.currentAssets].sort((a, b) => b.amount - a.amount)} currency={c} />
        </section>
      )}
    </>
  );
}
