import { CrudList } from '../components/CrudList';
import { balanceSheet, goalProgress } from '../calc';
import { money } from '../format';
import { GOAL_KINDS, type Goal, type Household } from '../types';

export function Goals({ h, setH }: { h: Household; setH: (h: Household) => void }) {
  const c = h.currency;
  const bs = balanceSheet(h);

  return (
    <>
      <CrudList<Goal>
        title="Mål"
        addLabel="Nytt mål"
        items={h.goals}
        onChange={(goals) => setH({ ...h, goals })}
        defaults={() => ({ kind: 'sparande', savedAmount: 0 })}
        prepareNew={(g) => (g.kind === 'skuldfri' ? { ...g, startAmount: bs.totalLiabilities } : g)}
        emptyText="Inga mål ännu. Exempel: buffert på tre månadslöner, kontantinsats till ny bostad, eller nettoförmögenhet på en miljon."
        fields={[
          { key: 'name', label: 'Namn', type: 'text', required: true },
          { key: 'kind', label: 'Typ av mål', type: 'select', options: GOAL_KINDS, required: true },
          {
            key: 'targetAmount',
            label: `Målbelopp (${c})`,
            type: 'number',
            required: true,
            hint: 'För "Minska skulderna till": den skuldnivå du vill nå (0 = skuldfri)',
          },
          {
            key: 'savedAmount',
            label: `Sparat hittills (${c})`,
            type: 'number',
            hidden: (d) => d.kind !== 'sparande',
          },
          { key: 'deadline', label: 'Klart senast', type: 'date', required: true },
        ]}
        columns={[
          { label: 'Mål', render: (g) => <>{g.name}<div className="muted small">{GOAL_KINDS[g.kind]}</div></> },
          { label: 'Klart senast', render: (g) => g.deadline },
          { label: 'Målbelopp', align: 'right', render: (g) => money(g.targetAmount, c) },
        ]}
      />

      {h.goals.map((g) => {
        const gp = goalProgress(g, h);
        const isDebt = g.kind === 'skuldfri';
        return (
          <section className="card goal" key={g.id}>
            <div className="card-head">
              <h2>{g.name}</h2>
              <span className={`badge ${gp.reached ? 'pos' : ''}`}>{gp.reached ? 'Uppnått 🎉' : `${Math.round(gp.progress * 100)} %`}</span>
            </div>
            <div className="bar-track big">
              <div className={`bar-fill ${gp.reached ? 'done' : ''}`} style={{ width: `${gp.progress * 100}%` }} />
            </div>
            <div className="goal-facts">
              <div><small>{isDebt ? 'Skulder nu' : g.kind === 'nettoformogenhet' ? 'Eget kapital nu' : 'Sparat'}</small>{money(gp.current, c)}</div>
              <div><small>Mål</small>{money(g.targetAmount, c)}</div>
              <div><small>{isDebt ? 'Kvar att betala av' : 'Kvar'}</small>{money(gp.remaining, c)}</div>
              <div><small>Månader kvar</small>{gp.monthsLeft}</div>
              <div>
                <small>{isDebt ? 'Amortering som behövs / mån' : 'Behöver sparas / mån'}</small>
                {gp.monthlyNeeded === null ? 'Deadline passerad' : money(gp.monthlyNeeded, c)}
              </div>
            </div>
            {g.kind === 'sparande' && !gp.reached && (
              <QuickDeposit onAdd={(amt) => setH({ ...h, goals: h.goals.map((x) => (x.id === g.id ? { ...x, savedAmount: x.savedAmount + amt } : x)) })} />
            )}
          </section>
        );
      })}
    </>
  );
}

function QuickDeposit({ onAdd }: { onAdd: (amount: number) => void }) {
  return (
    <form
      className="quick"
      onSubmit={(e) => {
        e.preventDefault();
        const input = e.currentTarget.elements.namedItem('amt') as HTMLInputElement;
        const v = Number(input.value.replace(',', '.'));
        if (Number.isFinite(v) && v !== 0) onAdd(v);
        input.value = '';
      }}
    >
      <input name="amt" type="number" step="any" inputMode="decimal" placeholder="Belopp" aria-label="Belopp att sätta in" />
      <button type="submit">Sätt in</button>
    </form>
  );
}
