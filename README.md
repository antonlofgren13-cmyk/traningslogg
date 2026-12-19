# Träningslogg

Webbapp för att logga gympass i telefonen. Öppna den här: **https://antonlofgren13-cmyk.github.io/traningslogg/**

Lägg den på hemskärmen innan du börjar logga (iPhone: Dela → Lägg till på hemskärmen). Då fungerar den som en vanlig app, även utan internet.

- Färdiga mallar för Push, Pull och Legs, och du kan ändra dem eller göra egna
- Över 300 övningar med rätt muskler inlagda. Sök på engelska, svenska eller muskel, till exempel "bänkpress" eller "bröst"
- Muskelkarta över vad du har tränat de senaste 7 dagarna
- Vilotimer på 2 minuter som startar när du bockar av ett set
- Rekordbok, historik, kalender och streak

Alla pass sparas bara i din egen telefon. Inget skickas någonstans, och ingen annan kan se dem.

Streak räknas i steg om tre pass: varje gång du hinner tre pass inom 7 dagar går den upp med ett.

## För den som vill ändra

Ren HTML, CSS och JavaScript utan byggsteg. Allt finns i `index.html`, och övningarna ligger i `GYM_EX`. En push till `main` uppdaterar sidan.

- Höj `APP_VERSION` i `index.html` och numret i `CACHE` i `sw.js` vid varje ändring, annars får telefonerna inte den nya versionen.
- Byt inte prefixet `traningslogg.` i lagringen, då försvinner allas pass.
- Testa med `python verktyg/apptest.py` och `python verktyg/apptest.py --ios` (kräver Edge på Windows).

Mallarna bygger på Jeff Nippards upplägg för Push Pull Legs.
