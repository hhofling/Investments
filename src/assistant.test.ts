import { describe, expect, it } from 'vitest';
import { applyChanges, buildRules, parseReply } from './assistant';
import { fixture } from './fixture.test-data';

describe('assistent', () => {
  it('ändrar en befintlig post och behåller id', () => {
    const h = fixture();
    const { changes } = parseReply(
      { reply: 'ok', changes: [{ action: 'upsert', list: 'assets', item: { id: 'a3', name: 'Buffertkonto', category: 'bank', value: '95 000' } }] },
      h,
    );
    expect(changes).toHaveLength(1);
    const next = applyChanges(h, changes);
    expect(next.assets.find((a) => a.id === 'a3')?.value).toBe(95_000);
    expect(next.assets).toHaveLength(h.assets.length);
  });

  it('lägger till ny post med standardvärden och nytt id', () => {
    const h = fixture();
    const { changes } = parseReply({ reply: '', changes: [{ action: 'upsert', list: 'expenses', item: { name: 'Hundförsäkring', amount: 4000, frequency: 'ar', category: 'påhittad' } }] }, h);
    const next = applyChanges(h, changes);
    const added = next.expenses.at(-1)!;
    expect(added.name).toBe('Hundförsäkring');
    expect(added.category).toBe('ovrigt');
    expect(added.frequency).toBe('ar');
    expect(added.id).toBeTruthy();
  });

  it('tar bort och byter namn, men ignorerar okända listor och id', () => {
    const h = fixture();
    const { changes } = parseReply(
      {
        changes: [
          { action: 'delete', list: 'liabilities', id: 'l3' },
          { action: 'delete', list: 'liabilities', id: 'finns-inte' },
          { action: 'upsert', list: 'hacks', item: { name: 'x' } },
          { action: 'upsert', list: 'incomes', item: { amount: 5 } },
          { action: 'rename', value: 'Familjen AB' },
        ],
      },
      h,
    );
    expect(changes.map((c) => c.action)).toEqual(['delete', 'rename']);
    const next = applyChanges(h, changes);
    expect(next.liabilities.some((l) => l.id === 'l3')).toBe(false);
    expect(next.name).toBe('Familjen AB');
  });

  it('klarar trasiga svar', () => {
    expect(parseReply(null, fixture())).toEqual({ reply: '', changes: [] });
    expect(parseReply({ reply: 'hej', changes: 'nej' }, fixture()).changes).toEqual([]);
  });

  it('skickar med datan i instruktionerna', () => {
    expect(buildRules(fixture(), '2026-12-22')).toContain('"Bolån SEB"');
  });
});
