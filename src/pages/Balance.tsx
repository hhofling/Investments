import { balanceSheet, debtCosts, type BalanceLine } from '../calc';
import { money, pct, todayIso } from '../format';
import type { Household } from '../types';
import { useConfirm } from '../components/Confirm';

export function Balance({ h, setH }: { h: Household; setH: (h: Household) => void }) {
  const ask = useConfirm();
  const bs = balanceSheet(h);
  const dc = debtCosts(h.liabilities);
  const c = h.currency;
  const history = [...h.snapshots].sort((a, b) => b.date.localeCompare(a.date));

  const closeBooks = () => {
    const date = todayIso();
    const snap = { date, assets: bs.totalAssets, liabilities: bs.totalLiabilities, equity: bs.equity };
    setH({ ...h, snapshots: [...h.snapshots.filter((s) => s.date !== date), snap] });
  };
  const removeSnap = async (date: string) => {
    if (await ask(`Ta bort bokslutet ${date}?`, 'Ta bort')) setH({ ...h, snapshots: h.snapshots.filter((s) => s.date !== date) });
  };

  return (
    <>
      <section className="card">
        <div className="card-head">
          <h2>Balansräkning per {todayIso()}</h2>
          <button className="primary" onClick={closeBooks} title="Sparar dagens siffror så att du kan följa utvecklingen">
            Gör bokslut
          </button>
        </div>
        <div className="balance">
          <div>
            <h3>Tillgångar</h3>
            <Group title="Anläggningstillgångar" lines={bs.fixedAssets} total={bs.totalFixedAssets} c={c} />
            <Group title="Omsättningstillgångar" lines={bs.currentAssets} total={bs.totalCurrentAssets} c={c} />
            <div className="bs-total"><span>Summa tillgångar</span><span>{money(bs.totalAssets, c)}</span></div>
          </div>
          <div>
            <h3>Eget kapital och skulder</h3>
            <div className="bs-group">
              <h4>Eget kapital</h4>
              <div className="bs-line"><span>Hushållets eget kapital</span><span className={bs.equity < 0 ? 'neg' : ''}>{money(bs.equity, c)}</span></div>
            </div>
            <Group title="Långfristiga skulder" lines={bs.longTermLiabilities} total={bs.longTermLiabilities.reduce((a, l) => a + l.amount, 0)} c={c} />
            <Group title="Kortfristiga skulder" lines={bs.shortTermLiabilities} total={bs.shortTermLiabilities.reduce((a, l) => a + l.amount, 0)} c={c} />
            <div className="bs-total"><span>Summa eget kapital och skulder</span><span>{money(bs.equity + bs.totalLiabilities, c)}</span></div>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Nyckeltal</h2>
        <dl className="ratios">
          <dt>Soliditet</dt><dd>{pct(bs.solidity)}<small>Andel av tillgångarna som är ”ägda” utan lån. Över 30–40 % brukar anses stabilt.</small></dd>
          <dt>Skuldsättningsgrad</dt><dd>{bs.debtToEquity === null ? '–' : bs.debtToEquity.toLocaleString('sv-SE', { maximumFractionDigits: 2 })}<small>Skulder delat med eget kapital.</small></dd>
          <dt>Snittränta</dt><dd>{dc.averageRate === null ? '–' : `${dc.averageRate.toLocaleString('sv-SE', { maximumFractionDigits: 2 })} %`}<small>Viktad efter lånens storlek.</small></dd>
          <dt>Räntekostnad / år</dt><dd>{money(dc.monthlyInterest * 12, c)}<small>Före ränteavdrag.</small></dd>
          <dt>Amortering / år</dt><dd>{money(dc.monthlyAmortization * 12, c)}<small>Amortering ökar ditt egna kapital – det är sparande.</small></dd>
        </dl>
      </section>

      <section className="card">
        <h2>Bokslut (historik)</h2>
        {history.length === 0 ? (
          <p className="muted">Inga bokslut ännu. Tryck på ”Gör bokslut” en gång i månaden för att följa hur hushållets egna kapital växer.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Datum</th><th className="right">Tillgångar</th><th className="right">Skulder</th><th className="right">Eget kapital</th><th className="right">Förändring</th><th /></tr></thead>
              <tbody>
                {history.map((s, i) => {
                  const prev = history[i + 1];
                  const diff = prev ? s.equity - prev.equity : null;
                  return (
                    <tr key={s.date}>
                      <td>{s.date}</td>
                      <td className="right">{money(s.assets, c)}</td>
                      <td className="right">{money(s.liabilities, c)}</td>
                      <td className="right">{money(s.equity, c)}</td>
                      <td className={`right ${diff === null ? '' : diff >= 0 ? 'pos' : 'neg'}`}>{diff === null ? '–' : `${diff >= 0 ? '+' : ''}${money(diff, c)}`}</td>
                      <td className="row-actions"><button className="link danger" onClick={() => removeSnap(s.date)}>Ta bort</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function Group({ title, lines, total, c }: { title: string; lines: BalanceLine[]; total: number; c: string }) {
  return (
    <div className="bs-group">
      <h4>{title}</h4>
      {lines.length === 0 && <div className="bs-line muted"><span>–</span><span>{money(0, c)}</span></div>}
      {lines.map((l) => (
        <div className="bs-line" key={l.label}><span>{l.label}</span><span>{money(l.amount, c)}</span></div>
      ))}
      <div className="bs-sub"><span>Summa {title.toLowerCase()}</span><span>{money(total, c)}</span></div>
    </div>
  );
}
