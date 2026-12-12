import { incomeStatement, type BalanceLine } from '../calc';
import { Bars } from '../components/Bars';
import { money, pct } from '../format';
import type { Household } from '../types';
import type { Page } from '../App';

export function IncomeStatementPage({ h, go }: { h: Household; go: (p: Page) => void }) {
  const r = incomeStatement(h);
  const c = h.currency;
  const empty = h.incomes.length + h.expenses.length === 0;

  return (
    <>
      {empty && (
        <section className="card hint">
          <p>Resultaträkningen byggs av hushållets intäkter och kostnader. <button className="link" onClick={() => go('budget')}>Lägg in intäkter och kostnader</button> för att komma igång.</p>
        </section>
      )}
      <section className="card">
        <h2>Resultaträkning (budget)</h2>
        <div className="table-wrap">
          <table className="is">
            <thead>
              <tr><th /><th className="right">Per månad</th><th className="right">Per år</th></tr>
            </thead>
            <tbody>
              <Head label="Rörelsens intäkter" />
              <Lines lines={r.revenue} c={c} />
              <Sum label="Summa intäkter" v={r.totalRevenue} c={c} />
              <Head label="Rörelsens kostnader" />
              <Lines lines={r.operatingCosts} c={c} neg />
              <Sum label="Summa kostnader" v={-r.totalOperatingCosts} c={c} />
              <Sum label="Rörelseresultat" v={r.operatingResult} c={c} strong />
              <Head label="Finansiella poster" />
              {r.financialIncome !== 0 && <Row label="Utdelningar och ränteintäkter" v={r.financialIncome} c={c} />}
              <Row label="Räntekostnader (från Skulder)" v={-r.interestCost} c={c} />
              {r.interestDeduction > 0 && <Row label="Skattereduktion för ränta (uppskattad)" v={r.interestDeduction} c={c} />}
              <Sum label="Summa finansiella poster" v={r.netFinancial} c={c} />
              <Sum label="Resultat (sparande)" v={r.result} c={c} total />
              <Head label="Disposition av resultatet" />
              <Row label="Amortering (minskar skulder)" v={-r.amortization} c={c} />
              <Sum label="Kvar efter amortering" v={r.freeCashFlow} c={c} strong />
            </tbody>
          </table>
        </div>
        <p className="muted small">
          Belopp efter skatt. Skattereduktionen är beräknad som 30 % av räntorna upp till 100 000 kr per år och 21 % därutöver.
          Värdeförändringar på bostad och investeringar syns i balansräkningen, inte här.
        </p>
      </section>

      <section className="card">
        <h2>Nyckeltal</h2>
        <dl className="ratios">
          <dt>Sparkvot</dt><dd className={r.savingsRate !== null && r.savingsRate < 0 ? 'neg' : ''}>{pct(r.savingsRate)}<small>Resultat delat med alla intäkter. Amortering räknas som sparande. 10–20 % brukar ses som bra.</small></dd>
          <dt>Boendekostnad</dt><dd>{pct(r.housingShare)}<small>Andel av intäkterna som går till boende (drift och bolåneränta efter avdrag).</small></dd>
          <dt>Buffert</dt><dd>{r.bufferMonths === null ? '–' : `${r.bufferMonths.toLocaleString('sv-SE', { maximumFractionDigits: 1 })} månader`}<small>Hur länge bankkontona räcker till alla utgifter, inklusive ränta och amortering. 3–6 månader är en vanlig tumregel.</small></dd>
        </dl>
      </section>

      {r.totalOperatingCosts > 0 && (
        <section className="card">
          <h2>Vart pengarna går (per månad)</h2>
          <Bars
            rows={[...r.operatingCosts, { label: 'Räntor (efter avdrag)', amount: r.interestCost - r.interestDeduction }, { label: 'Amortering', amount: r.amortization }]
              .filter((l) => l.amount > 0)
              .sort((a, b) => b.amount - a.amount)}
            currency={c}
          />
        </section>
      )}
    </>
  );
}

const Head = ({ label }: { label: string }) => (
  <tr className="is-head"><td colSpan={3}>{label}</td></tr>
);
function Row({ label, v, c }: { label: string; v: number; c: string }) {
  return (
    <tr><td>{label}</td><td className="right">{money(v, c)}</td><td className="right">{money(v * 12, c)}</td></tr>
  );
}
function Lines({ lines, c, neg }: { lines: BalanceLine[]; c: string; neg?: boolean }) {
  if (lines.length === 0) return <tr className="muted"><td>–</td><td className="right">{money(0, c)}</td><td className="right">{money(0, c)}</td></tr>;
  return <>{lines.map((l) => <Row key={l.label} label={l.label} v={neg ? -l.amount : l.amount} c={c} />)}</>;
}
function Sum({ label, v, c, strong, total }: { label: string; v: number; c: string; strong?: boolean; total?: boolean }) {
  return (
    <tr className={total ? 'is-total' : strong ? 'is-strong' : 'is-sum'}>
      <td>{label}</td>
      <td className={`right ${strong || total ? (v >= 0 ? 'pos' : 'neg') : ''}`}>{money(v, c)}</td>
      <td className={`right ${strong || total ? (v >= 0 ? 'pos' : 'neg') : ''}`}>{money(v * 12, c)}</td>
    </tr>
  );
}
