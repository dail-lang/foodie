# Coerenza dei dati e allenamento personalizzato — piano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** calcolatore, ricette, etichette "fonte di" e voto del giorno coerenti con le tabelle CREA; schede di allenamento costruite dal profilo e adattate ai dolori.

**Architecture:** la build (`tools/nutr_data.py`) aggiunge kcal e macro a NUTDB; l'app ricava da lì i valori del calcolatore e le etichette. Una libreria di esercizi etichettati + `buildProgram(profile, pains)` produce un programma nella stessa forma di `WK` così il runner `workout()` esistente lo esegue.

**Tech Stack:** HTML/JS in un file (`src/app.html` → `python3 tools/build.py` → `index.html`), Python per i dati, test Playwright `node tools/test.cjs [filtro]`.

**Spec:** `docs/superpowers/specs/2026-11-29-coerenza-e-allenamento-design.md`

## Global Constraints
- Offline, italiano, senza maiale; nessun dato né citazione USDA.
- Fonti: CREA prima, Banca dati svizzera dove CREA manca; fabbisogni LARN 2025 (`nutTargets`).
- "Fonte di" = una porzione copre **≥ 15%** del fabbisogno LARN del profilo.
- Profilo: livello `liv` (`base`|`medio`|`esperto`, default `base`), `dove` (`casa`|`attrezzi`|`palestra`, default `casa`), `gg` (2–5, default 3), `min` (30|45|60|75, default 45). Obiettivi esistenti: `ricomp`, `giu`, `mant`, `su`.
- Esercizi per sessione dai minuti: 30→4, 45→5, 60→6, 75→7. Serie: base 2–3, medio 3, esperto 3–4 sui fondamentali. Ripetizioni: `ricomp`/`su` 6–12 sui fondamentali, `giu`/`mant` 8–15.
- Suddivisioni: 2–3 giorni total body A/B; 4 alta/bassa ×2; 5 alta, bassa, alta, bassa, total body. Calendario (0=lun): 2→[0,3], 3→[0,2,4], 4→[0,1,3,4], 5→[0,1,2,4,5]; camminata nel primo giorno libero dopo l'ultimo allenamento.
- Dolori: zone `schiena`,`ginocchia`,`spalle`,`polsi`,`gomiti`,`collo`,`anche`,`caviglie`; `lieve` esclude carico 2 sulla zona, `forte` esclude carico ≥ 1 + avviso medico/fisioterapista.
- Aspetto Apple esistente (`.seg`, `.chip`, `.btn`, `.panel`); tutti i test attuali restano verdi.

## Review Focus
1. Profilo salvato prima di questa versione (senza `liv/dove/gg/min`): Allenati mostra la scheda con i valori di default, niente errori.
2. Dolori forti in quasi tutte le zone: la scheda resta generabile (sessioni più corte con nota), mai vuota o rotta.
3. Backup e ripristino portano i nuovi campi del profilo e i dolori (`dolori` in `BK_KEYS`).
4. Storico serie salvato con le vecchie chiavi (`casa-squat-a-corpo-libero`, `palestra-…`) continua a dare i suggerimenti di carico.
5. Cibi del calcolatore senza collegamento CREA (marche, catene, proteine in polvere) tengono i loro valori e lo dicono.

---

### Task 1: kcal e macro in NUTDB

**Files:** Modify `tools/nutr_data.py` (parse + build), `tools/nutr_ch.py` (load), `src/app.html` (rigenerato); Test `tools/test.cjs`.

**Interfaces:** Produces: ogni voce `NUTDB[code].m = [kcal, prot, carb, fat]` (numeri o null), per CREA e per i `ch…`.

- [ ] **Step 1: test** `nutrienti: kcal e macro CREA in tabella`:
```js
assertEq(await ev(p, () => { const m = NUTDB['106500'].m, t = NUTDB['ch13437'].m;
  return [m.length, Math.round(m[0]), Math.round(m[1]), t.length, t[0] > 100]; }), [4, 100, 23, 4, true]);
```
- [ ] **Step 2:** `node tools/test.cjs "kcal e macro"` → FAIL (`m` undefined).
- [ ] **Step 3:** `parse()` legge `Energia (kcal)`, `Proteine (g)`, `Carboidrati disponibili (g)`, `Lipidi (g)`; `nutr_ch.load()` legge `Energia, kilocalorie (kcal)`, `Proteine (g)`, `Glucidi, disponibili (g)`, `Lipidi, totali (g)`; `build()` scrive `m` in ogni voce. `python3 tools/nutr_data.py build && python3 tools/build.py`.
- [ ] **Step 4:** test PASS; suite intera verde.
- [ ] **Step 5:** commit `nutrienti: kcal e macro CREA in NUTDB`.

### Task 2: calcolatore con valori CREA, crudo e cotto

**Files:** Modify `src/app.html` (dopo `FOODS`: ricalcolo; testi "USDA"), `tools/nutr_foods.py` (codici cotti, composizioni), `tools/nutr_map.py` se serve; Create `tools/kcal_report.cjs` (elenco differenze); Test `tools/test.cjs`.

**Interfaces:** Consumes `NUTDB[c].m`. Produces: `foodMacros(m) -> {k,p,c,f,fib,cov}` (per 100 g da codice o composizione; `cov` = quota di grammi con dati) e, all'avvio, per ogni cibo di `FOODS` con `cov ≥ .9`: `f.k,f.p,f.c,f.f,f.fib` sostituiti e `f.crea=true`.

- [ ] **Step 1: test** `calcolatore: valori dalle tabelle CREA`:
```js
assertEq(await ev(p, () => { const bad = FOODS.filter(f => f.crea).filter(f => { const x = foodMacros(FOOD_CREA[f.n]); return Math.abs(x.k - f.k) > 1; }).map(f => f.n);
  const pollo = FOODS.find(f => f.n === 'Petto di pollo'), crudo = FOODS.find(f => f.n === 'Petto di pollo crudo');
  return [bad, FOODS.filter(f => f.crea).length > 280, pollo.crea, crudo && crudo.crea, crudo && crudo.k < pollo.k, /USDA/.test(document.documentElement.innerHTML)]; }),
  [[], true, true, true, true, false]);
```
e `calcolatore: i cibi senza tabella dicono da dove vengono i valori` (la riga di un cibo con `!f.crea` mostra "valore medio da etichetta").
- [ ] **Step 2:** FAIL (`foodMacros` non definita).
- [ ] **Step 3:** `foodMacros` + ricalcolo all'avvio; testi "CREA e USDA" → "tabelle CREA (banca dati svizzera dove mancano)" (righe con `USDA` in `src/app.html`).
- [ ] **Step 4:** `node tools/kcal_report.cjs` elenca i cibi con |Δkcal| > 25%; per ognuno: codice cotto CREA dove il nome è un cibo cotto (carni, pesce, legumi, verdure cotte), ingredienti cotti nelle composizioni (riso/pasta/noodles cotti), voce cruda aggiunta dove serve (`Petto di pollo crudo` almeno; altre a giudizio). Ripetere finché ogni differenza residua > 25% ha una riga di motivazione nel ledger.
- [ ] **Step 5:** test PASS, suite verde (aggiornare i test esistenti che fissavano kcal scritte a mano solo con Ruling nel ledger).
- [ ] **Step 6:** commit `calcolatore: calorie e macro dalle tabelle CREA, crudo e cotto distinti`.

### Task 3: ricette coerenti con i loro ingredienti

Aggiunta del pianificatore (Ruling: stesso tipo di errore richiesto dalla persona; le vitamine delle ricette vengono dagli ingredienti CREA, le calorie no).

**Files:** Modify `src/app.html` (`R`), Create `tools/recipe_report.cjs`; Test `tools/test.cjs`.

**Interfaces:** Consumes `NUTDB[c].m`, `ING_CREA`, `ingGrams`. Produces `recipeMacros(r) -> {k,p,c,f,cov}`.

- [ ] **Step 1: test** `ricette: calorie coerenti con gli ingredienti`:
```js
assertEq(await ev(p, () => R.filter(r => !r.tags.includes('mia')).filter(r => { const x = recipeMacros(r); return x.cov >= .9 && Math.abs(x.k - r.k) / x.k > .2; }).map(r => r.id)), []);
```
- [ ] **Step 2:** FAIL; `tools/recipe_report.cjs` stampa le ricette fuori soglia con p/c/f calcolati.
- [ ] **Step 3:** per ogni ricetta fuori soglia: correggere p/c/f della ricetta (o la quantità di un ingrediente se è il testo a essere sbagliato), arrotondati a 1 g.
- [ ] **Step 4:** test PASS, suite verde (i test del piano possono cambiare kcal giornaliere: Ruling se un valore atteso cambia).
- [ ] **Step 5:** commit `ricette: macro coerenti con gli ingredienti CREA`.

### Task 4: "fonte di" dai valori veri

**Files:** Modify `src/app.html` (`MICRO` solo per `antiox`/`probiotici`, `prep`, `F(...)` ultimo campo ignorato per i nutrienti misurati, scheda ricetta, calcolatore "Fonte di", `NUTR.w` se serve); Test `tools/test.cjs`.

**Interfaces:** Consumes `nutOfRecipe`, `nutOfFood`, `nutTargets`. Produces `MI_KEY = {fibre:'fib',vitC:'vC',potassio:'kk',calcio:'ca',ferro:'fe',magnesio:'mg',folati:'fol',B12:'b12',omega3:'o3',vitD:'vD',zinco:'zn',iodio:'i'}`, `sourcesOf(v /* array NUT_KEYS per porzione */, c /* copertura */) -> string[]` (chiavi di `NUTR`), `refreshSources()` che riassegna `r.mi` e `f.mi` (chiamata all'avvio e al salvataggio del profilo).

- [ ] **Step 1: test** `fonte di: dai valori veri, ≥ 15% del fabbisogno`:
```js
assertEq(await ev(p, () => { const T = nutTargets(profile); const wrong = [];
  R.forEach(r => { const n = nutOfRecipe(r, 1); Object.entries(MI_KEY).forEach(([m, k]) => { const i = NUT_KEYS.indexOf(k), src = n.c[i] >= .6 && n.v[i] >= .15 * T[i]; if (src !== r.mi.includes(m)) wrong.push(r.id + ':' + m); }); });
  return [wrong.slice(0, 5), R.find(r => r.id === 'yogurt-bosco').mi.includes('calcio')]; }), [[], true]);
```
e `fonte di: la fogliolina e il filtro Superfood usano la stessa lista` (numero sulla scheda = `r.mi.length`; filtro = `r.mi.length >= 5`).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** implementare; `antiox` e `probiotici` restano da `MICRO`; "Nutrienti chiave" nella scheda ricetta mostra solo `r.mi`.
- [ ] **Step 4:** generare piani Superfood per `onni`, `veg`, `vegan` e verificare `coverage(plan.days)[m] >= NUTR[m].w` per ogni m; se un minimo è irraggiungibile abbassarlo (Ruling con valore vecchio → nuovo). Suite verde.
- [ ] **Step 5:** commit `fonte di: etichette dai valori CREA`.

### Task 5: fibre del voto in grammi

**Files:** Modify `src/app.html` (`dayScore`, etichette `lab`); Test.

- [ ] **Step 1: test** `voto: fibre in grammi come nei nutrienti`:
```js
assertEq(await ev(p, () => { const k = todayKey(); log[k] = { items: [{ n: 'x', k: 500, p: 20, c: 60, f: 10, fib: 15, src: 'q' }], water: 0 };
  const sc = dayScore(log[k], calc(profile), false), T = nutTargets(profile)[NUT_KEYS.indexOf('fib')];
  return Math.abs(sc.parts.fibre - 15 * Math.min(1, 15 / T)) < .01; }), true);
```
e l'etichetta in Oggi mostra `Fibre` con `g` (es. `15/29 g`).
- [ ] **Step 2:** FAIL. **Step 3:** grammi = somma di `fib` delle voci, più fibre di `nutOfItem` per le voci di ricetta senza `fib`. **Step 4:** PASS + suite. **Step 5:** commit `voto: fibre in grammi`.

### Task 6: libreria di esercizi e `buildProgram`

**Files:** Modify `src/app.html` (nuova sezione dati `EX` vicino a `WK`, funzione `buildProgram`); Test.

**Interfaces:** Produces:
- `EX`: array di `{id, n, mov, eq /* 'nessuno'|'attrezzi'|'palestra' */, liv /* 0 base,1 medio,2 esperto */, art /* {zona:0|1|2} */, cue, main /* bool fondamentale */, old /* [vecchi exId] */}`; movimenti `squat`,`cerniera`,`mono`,`spintaO`,`spintaV`,`tirataO`,`tirataV`,`glutei`,`core`,`laterali`,`braccia`,`polpacci`. Ogni movimento ha ≥ 1 esercizio per ogni `eq` (con `nessuno` usabile anche da `attrezzi` e `palestra`, `attrezzi` anche da `palestra`) e ≥ 1 con carico ≤ 1 su ogni zona dove possibile.
- `buildProgram(p, pains) -> {t, sub, week:[[giorno, lettera]], days:[0..6], s:[{n, d, ex:[[nome, serieRip, cue, id, cambiato /* zona|'' */]]}], prog, note:[string]}`; `pains` = `{zona:'lieve'|'forte'}`.

- [ ] **Step 1: test** `allenamento: la scheda segue il profilo`:
```js
assertEq(await ev(p, () => { const P = (o) => ({ ...EXAMPLE, liv: 'base', dove: 'casa', gg: 3, min: 45, ...o });
  const a = buildProgram(P({}), {}), b = buildProgram(P({ gg: 4, min: 30, dove: 'palestra' }), {}), c = buildProgram(P({ gg: 5, min: 75, liv: 'esperto' }), {});
  const eqOk = a.s.every(s => s.ex.every(e => EX.find(x => x.id === e[3]).eq === 'nessuno'));
  return [a.s.length, a.days, a.s[0].ex.length, b.s.length, b.days, b.s[0].ex.length, c.days.length, c.s[0].ex.length, eqOk, JSON.stringify(buildProgram(P({}), {})) === JSON.stringify(a)]; }),
  [2, [0, 2, 4], 5, 4, [0, 1, 3, 4], 4, 5, 7, true, true]);
```
più `allenamento: ripetizioni dall'obiettivo e spalle per lo skinny fat` (`ricomp` → fondamentali con `6–` nelle ripetizioni e un esercizio `laterali` in ogni sessione total body; `giu` → `8–15`).
- [ ] **Step 2:** FAIL. **Step 3:** implementare (scelta deterministica: primo candidato valido in ordine di `EX`, A e B alternano varianti dello stesso movimento). **Step 4:** PASS + suite. **Step 5:** commit `allenamento: libreria di esercizi e schede dal profilo`.

### Task 7: profilo, vista Allenati e runner sul programma personale

**Files:** Modify `src/app.html` (`viewProfilo`, submit `#pf`, `EXAMPLE`, `viewAllenamento`, `trainBlock`, `isTrainDay`, `workout`, `exId`/`lastOf`, `woresume`); Test.

**Interfaces:** Consumes `buildProgram`, `EX`. Produces `myProgram() -> buildProgram(profileConDefault, store.get('dolori',{}))` memorizzato finché profilo o dolori non cambiano; `WK.mia` = `myProgram()`; `isTrainDay(d)` vero se `(d.getDay()+6)%7` è in `myProgram().days`; `lastOf(id)` legge anche le chiavi in `EX[id].old`.

- [ ] **Step 1: test** `allenamento: dal profilo alla scheda` (salva profilo con `gg 4, min 30, dove attrezzi` → Allenati mostra "4 giorni · 30 min · casa con manubri o elastici", 4 schede, `trainBlock` dice "su 4"); `allenamento: profilo vecchio senza i nuovi campi` (seed `pp.profile` senza `liv/dove/gg/min` → 3 giorni, nessun errore); `allenamento: lo storico vecchio vale ancora` (seed `pp.wlog` con `palestra-panca-piana-con-bilanciere-o-manubri` → il suggerimento della panca nella scheda personale cita quel peso).
- [ ] **Step 2:** FAIL. **Step 3:** implementare; i vecchi `WK.casa`/`WK.palestra` restano solo per riprendere un allenamento in corso salvato. **Step 4:** PASS + suite (i test che cliccano `[data-wk]` o leggono "Scheda A" vanno aggiornati con Ruling). **Step 5:** commit `allenamento: scheda personale dal profilo`.

### Task 8: dolori

**Files:** Modify `src/app.html` (sezione in `viewAllenamento`, `store 'dolori'`, `BK_KEYS`, runner: pulsante "Mi fa male"); Test.

**Interfaces:** Consumes `buildProgram(p, pains)`, `myProgram`. Produces `setPain(zona, livello|null)`; `data-act="pain"` con `data-z`, `data-l`; nel runner `data-act="wohurt"`.

- [ ] **Step 1: test** `dolori: lieve cambia gli esercizi pesanti per la zona`:
```js
assertEq(await ev(p, () => { const P = { ...EXAMPLE, liv: 'base', dove: 'casa', gg: 3, min: 45 }, ex = pr => pr.s.flatMap(s => s.ex);
  const z = buildProgram(P, { ginocchia: 'lieve' }), f = buildProgram(P, { ginocchia: 'forte' }), all = buildProgram(P, Object.fromEntries(['schiena','ginocchia','spalle','polsi','gomiti','collo','anche','caviglie'].map(k => [k, 'forte'])));
  const load = e => EX.find(x => x.id === e[3]).art.ginocchia || 0;
  return [ex(z).every(e => load(e) < 2), ex(z).some(e => e[4] === 'ginocchia'), ex(f).every(e => load(e) < 1), f.note.some(t => /medico|fisioterapista/.test(t)), all.s.length >= 2 && all.s.every(s => s.ex.length >= 1)]; }),
  [true, true, true, true, true]);
```
più `dolori: la sezione salva e la scheda si aggiorna` (tocco "Ginocchia" → "Lieve": la scheda mostra "Cambiato per: ginocchia"; "Passato" la ripristina), `dolori: "Mi fa male" durante l'allenamento cambia subito l'esercizio`, `dolori: backup e ripristino` (chiave `dolori`).
- [ ] **Step 2:** FAIL. **Step 3:** implementare. **Step 4:** PASS + suite. **Step 5:** commit `allenamento: dolori che adattano la scheda`.

### Task 9: chiusura
- [ ] Revisione finale del ramo (revisore fresco, modello più capace) con la Review Focus; un solo giro di correzioni RED→GREEN.
- [ ] Merge in `main`, push, pubblicazione artifact (regola "Fai sempre la 1").
