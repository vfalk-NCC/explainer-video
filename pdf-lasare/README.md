# Rödpenna

PDF-läsare för granskning: callouts, revisionsmoln, mätning, mängdning, stämplar, jämförelse och säker maskering. Allt körs i webbläsaren på den egna datorn. Den fristående filen har en regel som stoppar all nätverkstrafik.

## Använda

Öppna `dist/rodpenna.html` i Chrome eller Edge. I de webbläsarna sparar Ctrl+S direkt i originalfilen. I Firefox och Safari sparas en kopia i stället.

Markeringar sparas som vanliga PDF-annoteringar med färdigt utseende, så att andra PDF-program visar dem. En fil som sparats här kan öppnas igen utan att något går förlorat.

## Bygga och testa

```
npm install
npm run build     # dist/rodpenna.html (en fil) och dist/web/ (separata filer)
npm test          # kör varje verktyg i en riktig webbläsare, kräver Playwright
```

## Källkod

| Fil | Innehåll |
| --- | --- |
| `src/core.js` | DOM-hjälp, inställningar, dialoger, enheter och skala |
| `src/geom.js` | Markeringarnas geometri. En enda ritlista används både på skärmen och i PDF:en |
| `src/doc.js` | Öppna filer, läsa in befintliga annoteringar, textsökning, fästpunkter, automatisk säkerhetskopia |
| `src/view.js` | Kamera, sidvisning, länkar och formulärfält |
| `src/tools.js` | Verktyg och pekarhantering |
| `src/save.js` | Skriva PDF, platt export, maskering, rapport, CSV |
| `src/ui.js`, `src/panels.js`, `src/dialogs.js`, `src/main.js` | Menyer, paneler, dialoger, kommandon |

Markeringarnas koordinater är i punkter med y nedåt, med sidans egen vridning och beskärning inräknad. `page.T` räknar om till PDF:ens koordinater när filen sparas.

## Begränsningar

- Ingen OCR och ingen samtidig redigering med andra.
- PDF:ens egen text går inte att skriva om.
- Sidor där en maskering verkställs görs om till bilder i 200 dpi.
- En kopia av en lösenordsskyddad fil sparas utan lösenord om inget nytt anges.
- Digitala signaturer slutar gälla när filen ändras.

## Licenser

pdf.js (Apache 2.0), pdf-lib och fontkit från Cantoo (MIT), Lucide (ISC), Open Sans och Liberation Sans (OFL), DejaVu Sans (Bitstream Vera).
