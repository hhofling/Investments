/**
 * Valfria funktioner när appen körs som en Claude-artifact (claude.ai-länk).
 * Utanför den miljön returnerar allt null och appen faller tillbaka på localStorage.
 */
type ClaudeApi = { use: (name: string) => Promise<unknown> };

function getClaude(): Promise<ClaudeApi | null> {
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      const c = (window as unknown as { claude?: ClaudeApi }).claude;
      if (c && typeof c.use === 'function') return resolve(c);
      if (Date.now() - start > 3000) return resolve(null);
      setTimeout(tick, 100);
    };
    tick();
  });
}

export async function useCapability<T>(name: string): Promise<T | null> {
  try {
    const c = await getClaude();
    return c ? ((await c.use(name)) as T | null) : null;
  } catch {
    return null;
  }
}

// Minimal typning av de delar av db/user/downloads som används.
export interface DocSnap { exists: boolean; data(): unknown; metadata?: { fromCache?: boolean } }
export interface DocRef { get(): Promise<DocSnap>; set(v: unknown): Promise<void> }
export interface Db { doc(path: string): DocRef }
export interface User { id(): Promise<string> }
export interface Downloads { save(o: { filename: string; data: Blob | string }): Promise<unknown> }

/** Hämtar dokumentet där hushållets data sparas för den inloggade personen. */
export async function cloudDoc(): Promise<DocRef | null> {
  const [db, user] = await Promise.all([useCapability<Db>('db'), useCapability<User>('user')]);
  if (!db || !user) return null;
  try {
    const id = await user.id();
    return id ? db.doc(`data/users/${id}/household`) : null;
  } catch {
    return null;
  }
}
