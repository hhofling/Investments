# Hushållet AB

En webbapp för privatekonomi där hushållet behandlas som ett företag: tillgångar, skulder, balansräkning med nyckeltal, investeringar och ekonomiska mål. All text är på svenska och standardvalutan är SEK.

## Funktioner

- **Översikt** – eget kapital (nettoförmögenhet), soliditet, skuldkostnad per månad, investeringarnas avkastning, utveckling över tid och målen i korthet.
- **Balansräkning** – uppställd som i ett bolag (anläggnings-/omsättningstillgångar, eget kapital, lång-/kortfristiga skulder) med nyckeltal. Knappen *Gör bokslut* sparar dagens siffror så att du kan följa utvecklingen månad för månad.
- **Tillgångar** – bostad, fordon, bankkonton, pension m.m., med belåningsgrad när ett lån är kopplat till tillgången.
- **Skulder** – ränta, amortering, månadskostnad och tid kvar till skuldfrihet.
- **Investeringar** – innehav per typ och konto (ISK, KF, AF …) med avkastning.
- **Mål** – sparmål, mål för nettoförmögenhet och mål att minska skulderna. Visar hur mycket som behöver sparas/amorteras per månad.
- **Inställningar** – export/import som JSON, exempeldata och radering.

Data sparas lokalt i webbläsaren (`localStorage`). Inget skickas till någon server, så exportera gärna en backup ibland.

## Kom igång

```bash
npm install
npm run dev      # utvecklingsserver på http://localhost:5173
npm test         # enhetstester för beräkningarna
npm run build    # statisk build i dist/
```

`dist/` kan läggas på valfri statisk hosting (t.ex. GitHub Pages), eftersom appen använder relativa sökvägar.

## Struktur

- `src/types.ts` – datamodell och svenska etiketter
- `src/calc.ts` – alla beräkningar (balansräkning, nyckeltal, mål), testade i `src/calc.test.ts`
- `src/store.ts` – lagring i `localStorage`, import-normalisering och exempeldata
- `src/pages/` – en vy per menyval
- `src/components/` – återanvändbar lista/formulär och enkla diagram
