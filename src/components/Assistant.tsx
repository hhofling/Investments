import { useEffect, useRef, useState } from 'react';
import { applyChanges, buildRules, LIST_LABELS, parseReply, SCHEMA, type Change } from '../assistant';
import { money, todayIso } from '../format';
import { useCapability } from '../platform';
import type { Household } from '../types';

type Turn = { role: 'user' | 'assistant'; content: string };
type SampleFn = ((input: Turn[], opts?: object) => Promise<{ text: string }>) & {
  json: <T>(input: Turn[], opts?: object) => Promise<T>;
};
type Msg = {
  role: 'user' | 'assistant';
  text: string;
  changes?: Change[];
  state?: 'pending' | 'applied' | 'discarded';
  undo?: Household;
};

const ERRORS: Record<string, string> = {
  not_granted: 'Appen har inte fått tillåtelse att använda Claude.',
  rate_limited: 'För många frågor just nu, eller så är din användningsgräns nådd. Försök igen om en stund.',
  session_expired: 'Du behöver logga in på claude.ai igen.',
  invalid_json: 'Svaret gick inte att tolka. Försök igen, gärna med en enklare fråga.',
  refused: 'Claude kunde inte svara på det. Försök formulera om.',
};

const EXAMPLES = ['Höj elen för villan till 2 500 kr i månaden', 'Lägg till en kostnad för hundförsäkring på 4 000 kr per år', 'Vad är vår största kostnad?'];

export function Assistant({ h, setH }: { h: Household; setH: (h: Household) => void }) {
  const [sample, setSample] = useState<SampleFn | null>(null);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    useCapability<SampleFn>('sample').then((s) => s && setSample(() => s));
  }, []);
  useEffect(() => {
    const log = end.current?.parentElement;
    if (log) log.scrollTop = log.scrollHeight;
  }, [msgs, busy]);

  if (!sample || disabled) return null;

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    const history: Msg[] = [...msgs, { role: 'user', text }];
    setMsgs(history);
    setInput('');
    setBusy(true);
    ctl.current = new AbortController();
    const turns: Turn[] = [
      { role: 'user', content: buildRules(h, todayIso()) },
      ...history.slice(-12).map((m) => ({
        role: m.role,
        content: m.role === 'assistant' && m.changes?.length ? `${m.text}\n(Föreslagna ändringar: ${m.changes.length} st, ${m.state === 'applied' ? 'sparade' : m.state === 'discarded' ? 'avvisade' : 'ej sparade'})` : m.text,
      })),
    ];
    try {
      const raw = await sample.json<unknown>(turns, { cache: false, signal: ctl.current.signal });
      const { reply, changes } = parseReply(raw, h);
      setMsgs([...history, { role: 'assistant', text: reply || (changes.length ? 'Här är mitt förslag:' : 'Jag har inget förslag på det.'), changes, state: changes.length ? 'pending' : undefined }]);
    } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      if (code === 'not_granted' || code === 'sampling_disabled' || code === 'not_declared' || code === 'capability_disabled') {
        if (code !== 'not_granted') setDisabled(true);
      }
      if (code !== 'cancelled') setMsgs([...history, { role: 'assistant', text: ERRORS[code] ?? 'Något gick fel. Försök igen.' }]);
    } finally {
      setBusy(false);
    }
  };

  const update = (i: number, patch: Partial<Msg>) => setMsgs((m) => m.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const editField = (mi: number, ci: number, key: string, value: unknown) =>
    setMsgs((m) =>
      m.map((x, j) =>
        j !== mi ? x : { ...x, changes: x.changes!.map((c, k) => (k === ci && c.action === 'upsert' ? { ...c, item: { ...c.item, [key]: value } } : c)) },
      ),
    );

  return (
    <>
      <button className="assistant-fab primary" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? 'Stäng' : 'Fråga Claude'}
      </button>
      {open && (
        <aside className="assistant" aria-label="Chatt med Claude">
          <div className="assistant-head">
            <strong>Fråga Claude</strong>
            <button className="link" onClick={() => setOpen(false)}>Stäng</button>
          </div>
          <div className="assistant-log">
            {msgs.length === 0 && (
              <div className="muted small">
                <p>Be mig ändra poster eller fråga om er ekonomi. Jag visar ändringarna som fält som du kan justera innan du sparar.</p>
                {EXAMPLES.map((e) => (
                  <button key={e} className="chip" onClick={() => send(e)}>{e}</button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`bubble ${m.role === 'user' ? 'me' : 'bot'}`}>
                <p>{m.text}</p>
                {m.changes && m.changes.length > 0 && (
                  <div className="proposal">
                    {m.changes.map((c, ci) => (
                      <ChangeCard key={ci} c={c} h={h} editable={m.state === 'pending'} onEdit={(k, v) => editField(i, ci, k, v)} />
                    ))}
                    {m.state === 'pending' && (
                      <div className="form-actions">
                        <button className="primary" onClick={() => { update(i, { state: 'applied', undo: h }); setH(applyChanges(h, m.changes!)); }}>Spara ändringar</button>
                        <button onClick={() => update(i, { state: 'discarded' })}>Avvisa</button>
                      </div>
                    )}
                    {m.state === 'applied' && (
                      <div className="form-actions small">
                        <span className="pos">Sparat.</span>
                        {m.undo && <button className="link" onClick={() => { setH(m.undo!); update(i, { state: 'discarded', undo: undefined }); }}>Ångra</button>}
                      </div>
                    )}
                    {m.state === 'discarded' && <div className="muted small">Inte sparat.</div>}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="bubble bot muted">
                Tänker … <button className="link" onClick={() => ctl.current?.abort()}>Avbryt</button>
              </div>
            )}
            <div ref={end} />
          </div>
          <form className="assistant-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <textarea
              value={input}
              rows={2}
              placeholder="T.ex. sänk maten till 11 000 kr"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
            />
            <button type="submit" className="primary" disabled={busy || !input.trim()}>Skicka</button>
          </form>
        </aside>
      )}
    </>
  );
}

function ChangeCard({ c, h, editable, onEdit }: { c: Change; h: Household; editable: boolean; onEdit: (k: string, v: unknown) => void }) {
  if (c.action === 'rename') return <div className="change"><b>Nytt namn på hushållet:</b> {c.value}</div>;
  if (c.action === 'delete') {
    const item = (h[c.list] as { id: string; name?: string }[]).find((i) => i.id === c.id);
    return <div className="change del"><b>Ta bort {LIST_LABELS[c.list].toLowerCase()}:</b> {item?.name ?? c.id}</div>;
  }
  const existing = typeof c.item.id === 'string' ? (h[c.list] as unknown as Record<string, unknown>[]).find((i) => i.id === c.item.id) : undefined;
  return (
    <div className={`change ${existing ? '' : 'new'}`}>
      <b>{existing ? 'Ändra' : 'Ny'} {LIST_LABELS[c.list].toLowerCase()}</b>
      <div className="change-fields">
        {Object.entries(SCHEMA[c.list]).filter(([k]) => k !== 'securedBy').map(([k, spec]) => {
          const v = c.item[k];
          const changed = existing && existing[k] !== v;
          const was = changed && existing[k] !== undefined ? (spec.type === 'number' ? money(Number(existing[k]), h.currency) : spec.enum ? spec.enum[String(existing[k])] : String(existing[k])) : null;
          return (
            <label key={k} className={changed ? 'changed' : ''}>
              <span>{spec.label}{was !== null && <em> (var {was})</em>}</span>
              {spec.enum ? (
                <select disabled={!editable} value={String(v ?? '')} onChange={(e) => onEdit(k, e.target.value)}>
                  {Object.entries(spec.enum).map(([val, l]) => <option key={val} value={val}>{l}</option>)}
                </select>
              ) : (
                <input
                  disabled={!editable}
                  type={spec.type === 'number' ? 'number' : spec.type === 'date' ? 'date' : 'text'}
                  step="any"
                  value={v === undefined ? '' : String(v)}
                  onChange={(e) => onEdit(k, spec.type === 'number' ? (e.target.value === '' ? 0 : Number(e.target.value)) : e.target.value)}
                />
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}
