import { useState } from 'react';
import { emptyHousehold, exampleHousehold, normalize, type SyncStatus } from '../store';
import { todayIso } from '../format';
import { useCapability, type Downloads } from '../platform';
import { useConfirm } from '../components/Confirm';
import type { Household } from '../types';

const STATUS_TEXT: Record<SyncStatus, string> = {
  local: 'Data sparas bara lokalt i den här webbläsaren. Exportera regelbundet som backup, eller för att flytta till en annan enhet.',
  connecting: 'Ansluter …',
  cloud: 'Data sparas privat på ditt claude.ai-konto och följer med mellan dator och mobil. Bara du kan se den.',
  saving: 'Sparar …',
  error: 'Kunde inte nå molnlagringen just nu. Ändringar sparas lokalt i webbläsaren tills vidare.',
};

export function Settings({ h, setH, status }: { h: Household; setH: (h: Household) => void; status: SyncStatus }) {
  const ask = useConfirm();
  const [msg, setMsg] = useState<string | null>(null);

  const exportJson = async () => {
    const json = JSON.stringify(h, null, 2);
    const filename = `hushallet-${todayIso()}.json`;
    const dl = await useCapability<Downloads>('downloads');
    if (dl) {
      try {
        await dl.save({ filename, data: new Blob([json], { type: 'application/json' }) });
        return setMsg('Exporten är sparad.');
      } catch {
        /* nekad – prova nästa sätt */
      }
    }
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = filename;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      /* ignoreras */
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(h));
      setMsg('Datan är kopierad. Klistra in den i en fil eller anteckning som backup.');
    } catch {
      setMsg('Kunde inte kopiera till urklipp.');
    }
  };

  const importText = async (text: string) => {
    try {
      const data = normalize(JSON.parse(text));
      if (await ask('Ersätta all nuvarande data med den importerade?', 'Ersätt')) {
        setH(data);
        setMsg('Importen är klar.');
      }
    } catch {
      setMsg('Kunde inte läsa datan. Är det en JSON-export från appen?');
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
        <p className="muted">{STATUS_TEXT[status]}</p>
        <div className="form-actions">
          <button className="primary" onClick={exportJson}>Exportera fil</button>
          <button onClick={copyJson}>Kopiera data</button>
          <label className="button">
            Importera fil…
            <input type="file" accept="application/json,.json" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) importText(await f.text());
            }} />
          </label>
          <button onClick={async () => (await ask('Ersätta nuvarande data med exempeldata?', 'Ersätt')) && setH(exampleHousehold())}>Ladda exempeldata</button>
          <button className="danger" onClick={async () => (await ask('Radera ALL data? Det går inte att ångra.', 'Radera')) && setH(emptyHousehold())}>Radera allt</button>
        </div>
        {msg && <p className="notice">{msg}</p>}
        <details>
          <summary>Klistra in data</summary>
          <form className="paste" onSubmit={(e) => {
            e.preventDefault();
            const t = (e.currentTarget.elements.namedItem('json') as HTMLTextAreaElement).value;
            if (t.trim()) importText(t);
          }}>
            <textarea name="json" rows={4} placeholder="Klistra in en export här" />
            <button type="submit">Importera</button>
          </form>
        </details>
      </section>
    </>
  );
}
