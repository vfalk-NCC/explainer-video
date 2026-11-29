# NSV – produktionsmetodik som filmserie

Berättarröst på engelska (Kokoro, am_michael), svenska termer under varje termkort.

| # | Mapp | Längd |
|---|---|---|
| 01 | `nsv-01-rock-excavation` | 1:47 |
| 02 | `nsv-02-rock-support` | 1:34 |
| 03 | `nsv-03-foundation-prep` | 1:32 |
| 04 | `nsv-04-concrete-foundation` | 1:52 |
| 05 | `nsv-05-steel-erection` | 1:12 |
| 06 | `nsv-06-mechanical` | 1:17 |
| 07 | `nsv-07-finished-plant` | 0:54 |

Rendera: `node tools/render.mjs nsv-0X-... --aspect 9x16` (och `16x9`). Ändra byggplatsen för alla filmer i `videos/nsv-site.js`.

Sju sammanhängande explainers. **Slutbilden i film N är startbilden i film N+1**: samma diorama, samma kameravinkel, samma ljus.

## Hur kontinuiteten byggs tekniskt
- **En gemensam byggplats:** `videos/nsv-site.js` bygger dioramat (berg, schakt, fundament, stål, maskiner) som funktion av `stage` 0–7.
  Varje film importerar den och animerar bara sitt eget steg. Då kan slutbild och startbild aldrig glida isär.
- **Överlämningsbild:** samma kameraposition på sista keyn i film N och första keyn i film N+1. Sista 1,5 s är en lugn hold, första 1,5 s i nästa film likaså.
- **Seriebricka:** liten "01 / 07"-märkning i hörnet + nästa avsnitts namn på slutbilden ("Nästa: Bergförstärkning").

## Serien
| # | Film | Startbild | Slutbild (= nästa films start) |
|---|---|---|---|
| 01 | Losshållning | Orört berg, utsatta pålar | Sprängd, utlastad schakt + inmätningens punktmoln |
| 02 | Bergförstärkning | Schakten | Skrotade väggar, bultar, sprutbetong |
| 03 | Grundläggning | Förstärkt schakt | Rensat berg, avjämning, bergförankringar, utsättningsmärken |
| 04 | Betongfundament | Grundlagd botten | Färdigt fundament med ingjutna bultgrupper |
| 05 | Stålmontage | Fundamentet | Stagad stålstomme |
| 06 | Mekanisk installation | Stålstommen | Maskiner uppriktade och fastbultade |
| 07 | Färdig anläggning | Hela anläggningen | Utzoomning: alla lager i ett snitt + serieavslut |

## Kapitel per film (story engine: naiv lösning → fel → åtgärd → term)
**01 Losshållning** – se `nsv-01-rock-excavation/mindmap.md`

**02 Bergförstärkning**
1. Lösa block faller efter salvan → **skrotning**
2. Sprickor bildar kilar som glider ut → **bergbult**
3. Småsten lossnar mellan bultarna, frost/vatten vittrar → **sprutbetong** (fiberarmerad)
4. Vattentryck bakom sprutbetongen → **dränering**

**03 Grundläggning**
1. Betong på smutsigt, sprängskadat berg = en kudde av krossmaterial, fundamentet sätter sig/glider → **bergrensning**
2. Ojämn botten, formen kan inte stå → **avjämningsgjutning**
3. Vind på hög stålstomme och maskinlaster lyfter/välter fundamentet → **bergförankring** (ingjutna stag)
4. Allt måste hamna exakt rätt → **utsättning** (inmätning av läge och höjd)

**04 Betongfundament**
1. Färsk betong trycker som vätska, formen buktar och spricker → **form** med formstag
2. Betong klarar tryck men inte drag, spricker vid böjning → **armering** (+ täckskikt)
3. Borra efteråt = träffar armering, hamnar fel → **ingjutningsgods** (bultgrupper i mall, mm-tolerans)
4. Luftfickor (stensöm) → **vibrering**
5. Frost i ung betong → **härdning** (täckning + värme)

**05 Stålmontage**
1. Pelare direkt på betong står snett, går inte att justera → justermuttrar + **undergjutning**
2. Ledade ramar trycks snett av vind (parallellogram) → **stagning**
3. Halvbyggd stomme är som svagast → **montageordning** med tillfällig stagning

**06 Mekanisk installation** *(generisk transportbandsdrift: motor, växel, trumma – byt mot NSV:s verkliga maskiner vid behov)*
1. Maskin sitter snett → lager slits → **uppriktning** (shims + precisionsvattenpass)
2. Axlar ur linje → kopplingen slits sönder → **axeluppriktning** (laser)
3. Full last direkt → stopp och haveri → **idrifttagning** i steg

**07 Färdig anläggning**
1. Öppen stomme, snö och kyla → **klimatskal**
2. Uppstart: malm flödar
3. Genomgång lager för lager (maskin → stål → fundament → förankring → bergförstärkning → schakt)
