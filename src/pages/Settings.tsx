import { emptyHousehold, exampleHousehold, normalize } from '../store';
import { todayIso } from '../format';
import type { Household } from '../types';

export function Settings({ h, setH }: { h: Household; setH: (h: Household) => void }) {
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(h, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hushallet-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (file: File) => {
    try {
      const data = normalize(JSON.parse(await file.text()));
      if (confirm('Ersätta all nuvarande data med innehållet i filen?')) setH(data);
    } catch {
      alert('Kunde inte läsa filen. Är det en JSON-export från appen?');
    }
  };

  return (
    <>
      <section className="card">
        <h2>Hushållet</h2>
        <div className="form">
          <label>
            <span>Namn på ”bolaget”</span>
            <input value={h.name} onChange={(e) => setH({ ...h, name: e.target.value })} />
          </label>
          <label>
            <span>Valuta</span>
            <select value={h.currency} onChange={(e) => setH({ ...h, currency: e.target.value })}>
              <option value="SEK">SEK</option>
              <option value="EUR">EUR</option>
              <option value="NOK">NOK</option>
              <option value="DKK">DKK</option>
              <option value="USD">USD</option>
            </select>
            <small>Endast visning – beloppen räknas inte om.</small>
          </label>
        </div>
      </section>

      <section className="card">
        <h2>Data</h2>
        <p className="muted">All data sparas bara lokalt i den här webbläsaren. Exportera regelbundet som backup, eller för att flytta till en annan enhet.</p>
        <div className="form-actions">
          <button className="primary" onClick={exportJson}>Exportera (JSON)</button>
          <label className="button">
            Importera…
            <input type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          </label>
          <button onClick={() => confirm('Ersätta nuvarande data med exempeldata?') && setH(exampleHousehold())}>Ladda exempeldata</button>
          <button className="danger" onClick={() => confirm('Radera ALL data? Det går inte att ångra.') && setH(emptyHousehold())}>Radera allt</button>
        </div>
      </section>
    </>
  );
}
