import { useState, type ReactNode } from 'react';
import { uid } from '../format';
import { useConfirm } from './Confirm';

export type Field<T> = {
  key: keyof T & string;
  label: string;
  type: 'text' | 'number' | 'select' | 'date';
  options?: Record<string, string>;
  required?: boolean;
  step?: string;
  hint?: string;
  /** Dölj fältet beroende på övriga värden */
  hidden?: (draft: Partial<T>) => boolean;
};

export type Column<T> = {
  label: string;
  render: (item: T) => ReactNode;
  align?: 'right';
};

type Props<T extends { id: string }> = {
  title: string;
  addLabel: string;
  items: T[];
  fields: Field<T>[];
  columns: Column<T>[];
  defaults: () => Partial<T>;
  onChange: (items: T[]) => void;
  /** Körs innan ett nytt objekt sparas, t.ex. för att sätta härledda fält */
  prepareNew?: (item: T) => T;
  emptyText: string;
  footer?: ReactNode;
};

export function CrudList<T extends { id: string }>(p: Props<T>) {
  const [draft, setDraft] = useState<Partial<T> | null>(null);
  const ask = useConfirm();
  const editing = draft && 'id' in draft && draft.id;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (editing) {
      p.onChange(p.items.map((i) => (i.id === draft.id ? ({ ...i, ...draft } as T) : i)));
    } else {
      let item = { ...draft, id: uid() } as T;
      if (p.prepareNew) item = p.prepareNew(item);
      p.onChange([...p.items, item]);
    }
    setDraft(null);
  };

  const remove = async (item: T) => {
    if (await ask(`Ta bort "${(item as { name?: string }).name ?? 'posten'}"?`, 'Ta bort')) {
      p.onChange(p.items.filter((i) => i.id !== item.id));
    }
  };

  return (
    <section className="card">
      <div className="card-head">
        <h2>{p.title}</h2>
        {!draft && (
          <button className="primary" onClick={() => setDraft(p.defaults())}>
            + {p.addLabel}
          </button>
        )}
      </div>

      {draft && (
        <form className="form" onSubmit={save}>
          {p.fields
            .filter((f) => !f.hidden?.(draft))
            .map((f) => (
              <label key={f.key}>
                <span>{f.label}</span>
                {f.type === 'select' ? (
                  <select
                    value={String(draft[f.key] ?? '')}
                    required={f.required}
                    onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value || undefined })}
                  >
                    {!f.required && <option value="">–</option>}
                    {Object.entries(f.options ?? {}).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.type}
                    step={f.step ?? (f.type === 'number' ? 'any' : undefined)}
                    inputMode={f.type === 'number' ? 'decimal' : undefined}
                    required={f.required}
                    value={draft[f.key] === undefined ? '' : String(draft[f.key])}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        [f.key]:
                          f.type === 'number'
                            ? e.target.value === ''
                              ? undefined
                              : Number(e.target.value.replace(',', '.'))
                            : e.target.value,
                      })
                    }
                  />
                )}
                {f.hint && <small>{f.hint}</small>}
              </label>
            ))}
          <div className="form-actions">
            <button type="submit" className="primary">
              {editing ? 'Spara' : 'Lägg till'}
            </button>
            <button type="button" onClick={() => setDraft(null)}>
              Avbryt
            </button>
          </div>
        </form>
      )}

      {p.items.length === 0 ? (
        <p className="muted">{p.emptyText}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {p.columns.map((c) => (
                  <th key={c.label} className={c.align}>
                    {c.label}
                  </th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {p.items.map((item) => (
                <tr key={item.id}>
                  {p.columns.map((c) => (
                    <td key={c.label} className={c.align}>
                      {c.render(item)}
                    </td>
                  ))}
                  <td className="row-actions">
                    <button className="link" onClick={() => setDraft({ ...item })}>
                      Ändra
                    </button>
                    <button className="link danger" onClick={() => remove(item)}>
                      Ta bort
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            {p.footer}
          </table>
        </div>
      )}
    </section>
  );
}
