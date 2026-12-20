# Träningslogg

Webbapp för gympass och mat i telefonen. Öppna den här: **https://antonlofgren13-cmyk.github.io/traningslogg/**

Lägg den på hemskärmen innan du börjar logga (iPhone: Dela → Lägg till på hemskärmen). Då fungerar den som en vanlig app, även utan internet.

Svep i sidled mellan flikarna. Svep åt höger går tillbaka när du har öppnat något.

- **Träning:** pass med uppvärmningsset, RPE, vilotimer och förslag på ökning. Mallar, färdiga pass, veckoschema, kalender, rekordbok och historik
- **Övningar:** över 300 övningar med rätt muskler. Varje övning visar alla set du har gjort, rekord per antal reps och en kurva
- **Statistik:** muskelkarta, set per muskel mot dina mål, volym, rapporter för månad och år, räknare för 1RM, viktskivor och RPE
- **Mat:** dagbok med kalorier och näring, 2 600 livsmedel, streckkod, recept, veckomeny med inköpslista, vatten, Matpoäng och fasta
- **Jag:** vikt och mått, inställningar och säkerhetskopia

Ett set får märket PR när du lyfter tyngre än någonsin, gör fler reps på en vikt du har kört förut, slår din bästa vikt för så många reps eller når ett högre uppskattat 1RM. Första gången du kör en övning räknas inte.

## Vad som sparas

Allt du loggar sparas bara i din egen telefon. När du själv söker bland varor i affären eller skannar en streckkod skickas sökordet eller koden till Open Food Facts. Inget annat skickas. Kamerabilden lämnar aldrig telefonen.

Kalorimålen är uppskattningar och ersätter inte råd från vården.

## För den som vill ändra

Ren HTML, CSS och JavaScript utan byggsteg. En push till `main` uppdaterar sidan.

| Fil | Innehåll |
|---|---|
| `app.js` | lagring, haptik, flikar, svep, fönster och diagram |
| `ovningar.js` | övningar, muskler, mallar och övningssökning |
| `traning.js` | pass, PR, historik, rekord och övningssidan |
| `statistik.js` | statistik, mål, rapporter och räknare |
| `mat.js`, `mat.json` | matfliken och livsmedlen |
| `jag.js` | vikt, inställningar, säkerhetskopia och start |

- Höj `APP_VERSION` i `app.js` och numret i `CACHE` i `sw.js` vid varje ändring, annars får telefonerna inte den nya versionen.
- Byt inte prefixet `traningslogg.` i lagringen, då försvinner allas loggar.
- Testa med `python verktyg/apptest.py` och `python verktyg/apptest.py --ios` (kräver Edge på Windows).

## Källor

Livsmedelsdata från [Livsmedelsverkets livsmedelsdatabas](https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen/) (CC BY 4.0, omräknad till ett mindre format) och [Open Food Facts](https://world.openfoodfacts.org) (ODbL). Mallarna bygger på Jeff Nippards upplägg för Push Pull Legs.
