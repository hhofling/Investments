import { money } from '../format';

/** Enkel horisontell fördelning (staplar) utan externa beroenden. */
export function Bars({ rows, currency }: { rows: { label: string; amount: number }[]; currency: string }) {
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.amount)));
  const total = rows.reduce((a, r) => a + r.amount, 0);
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar-row" key={r.label}>
          <div className="bar-label">
            <span>{r.label}</span>
            <span>
              {money(r.amount, currency)}
              {total > 0 && <em> · {Math.round((r.amount / total) * 100)} %</em>}
            </span>
          </div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(Math.abs(r.amount) / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Liten linjegraf för nettoförmögenhet över tid. */
export function Sparkline({ points }: { points: { date: string; value: number }[] }) {
  if (points.length < 2) return null;
  const w = 600;
  const h = 140;
  const pad = 8;
  const vals = points.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const xy = points.map((p, i) => [
    pad + (i / (points.length - 1)) * (w - 2 * pad),
    h - pad - ((p.value - min) / span) * (h - 2 * pad),
  ]);
  const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg className="sparkline" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Nettoförmögenhet över tid">
      <path d={`${d} L${xy[xy.length - 1][0]},${h} L${xy[0][0]},${h} Z`} className="spark-area" />
      <path d={d} className="spark-line" />
      {xy.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.5} className="spark-dot">
          <title>{`${points[i].date}: ${Math.round(points[i].value).toLocaleString('sv-SE')} kr`}</title>
        </circle>
      ))}
    </svg>
  );
}
