import { balanceSheet, debtCosts, goalProgress, incomeStatement, investmentSummary } from '../calc';
import { Sparkline } from '../components/Bars';
import { money, pct } from '../format';
import type { Household } from '../types';
import type { Page } from '../App';

export function Overview({ h, go }: { h: Household; go: (p: Page) => void }) {
  const bs = balanceSheet(h);
  const dc = debtCosts(h.liabilities);
  const inv = investmentSummary(h.investments);
  const is = incomeStatement(h);
  const c = h.currency;
  const history = [...h.snapshots].sort((a, b) => a.date.localeCompare(b.date));
  const last = history[history.length - 1];

  return (
    <>
      <div className="kpis">
        <Kpi label="Eget kapital (nettoförmögenhet)" value={money(bs.equity, c)} tone={bs.equity >= 0 ? 'pos' : 'neg'}
          sub={last ? `${bs.equity - last.equity >= 0 ? '+' : ''}${money(bs.equity - last.equity, c)} sedan bokslut ${last.date}` : 'Inget bokslut gjort ännu'} />
        <Kpi label="Totala tillgångar" value={money(bs.totalAssets, c)} />
        <Kpi label="Totala skulder" value={money(bs.totalLiabilities, c)} />
        {h.incomes.length + h.expenses.length > 0 && (
          <Kpi label="Resultat / mån (sparande)" value={money(is.result, c)} tone={is.result >= 0 ? 'pos' : 'neg'} sub={`Sparkvot ${pct(is.savingsRate)}`} />
        )}
        <Kpi label="Soliditet" value={pct(bs.solidity)} sub="Eget kapital / tillgångar" />
        <Kpi label="Skuldkostnad / mån" value={money(dc.monthlyTotal, c)} sub={`Ränta ${money(dc.monthlyInterest, c)} + amortering ${money(dc.monthlyAmortization, c)}`} />
        <Kpi label="Investeringar" value={money(inv.marketValue, c)} tone={inv.gain >= 0 ? 'pos' : 'neg'}
          sub={`${inv.gain >= 0 ? '+' : ''}${money(inv.gain, c)} (${pct(inv.returnPct)})`} />
      </div>

      {history.length >= 2 && (
        <section className="card">
          <h2>Nettoförmögenhet över tid</h2>
          <Sparkline points={history.map((s) => ({ date: s.date, value: s.equity }))} />
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <h2>Mål</h2>
          <button className="link" onClick={() => go('goals')}>Visa alla →</button>
        </div>
        {h.goals.length === 0 ? (
          <p className="muted">Inga mål ännu. <button className="link" onClick={() => go('goals')}>Sätt ditt första mål</button>.</p>
        ) : (
          h.goals.map((g) => {
            const gp = goalProgress(g, h);
            return (
              <div key={g.id} className="goal-mini">
                <div className="bar-label">
                  <span>{g.name}</span>
                  <span>{Math.round(gp.progress * 100)} %</span>
                </div>
                <div className="bar-track"><div className={`bar-fill ${gp.reached ? 'done' : ''}`} style={{ width: `${gp.progress * 100}%` }} /></div>
              </div>
            );
          })
        )}
      </section>

      {h.assets.length + h.liabilities.length + h.investments.length === 0 && (
        <section className="card hint">
          <h2>Kom igång</h2>
          <p>Tänk på hushållet som ett bolag: allt ni äger är <strong>tillgångar</strong>, allt ni är skyldiga är <strong>skulder</strong>, och skillnaden är hushållets <strong>egna kapital</strong>.</p>
          <ol>
            <li><button className="link" onClick={() => go('assets')}>Lägg in tillgångar</button> (bostad, bil, bankkonton, pension)</li>
            <li><button className="link" onClick={() => go('liabilities')}>Lägg in skulder</button> (bolån, billån, CSN …)</li>
            <li><button className="link" onClick={() => go('budget')}>Lägg in intäkter och kostnader</button> för att få en resultaträkning</li>
            <li><button className="link" onClick={() => go('investments')}>Lägg in investeringar</button> (fonder, aktier)</li>
            <li><button className="link" onClick={() => go('balance')}>Gör ett bokslut</button> varje månad för att följa utvecklingen</li>
          </ol>
          <p className="muted">Vill du bara titta runt? Ladda exempeldata under <button className="link" onClick={() => go('settings')}>Inställningar</button>.</p>
        </section>
      )}
    </>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'pos' | 'neg' }) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className={`kpi-value ${tone ?? ''}`}>{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}
