import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type Ask = (message: string, okLabel?: string) => Promise<boolean>;
const Ctx = createContext<Ask>(async () => false);

/** Egen bekräftelseruta, eftersom window.confirm blockeras i inbäddade vyer. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ message: string; ok: string; resolve: (v: boolean) => void } | null>(null);
  const ask = useCallback<Ask>(
    (message, ok = 'OK') => new Promise((resolve) => setState({ message, ok, resolve })),
    [],
  );
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  return (
    <Ctx.Provider value={ask}>
      {children}
      {state && (
        <div className="modal-bg" onClick={() => close(false)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <p>{state.message}</p>
            <div className="form-actions">
              <button className="primary" autoFocus onClick={() => close(true)}>{state.ok}</button>
              <button onClick={() => close(false)}>Avbryt</button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

export const useConfirm = () => useContext(Ctx);
