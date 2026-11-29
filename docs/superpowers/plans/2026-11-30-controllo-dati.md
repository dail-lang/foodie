# Controllo completo di ricette e valori nutrizionali — piano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** ogni numero che l'app mostra su ricette e cibi è coerente con i suoi ingredienti e con le tabelle CREA (svizzera dove mancano), e i controlli restano come test.

**Architecture:** correzioni di dati in `tools/nutr_map.py`, `tools/nutr_foods.py` e `src/app.html` (array `R`, `FOODS`); controlli automatici in `tools/test.cjs`.

**Spec:** richiesta della persona (30/11/2026): "controlla se le ricette e i valori nutrizionali sono giusti. Controlla tutto." Riferimenti: `docs/superpowers/specs/2026-11-27-nutrienti-design.md`, `docs/superpowers/specs/2026-11-29-coerenza-e-allenamento-design.md` (valori CREA, niente USDA, crudo/cotto distinti, due schermate non devono mai dire numeri diversi).

## Già verificato prima del piano (nessuna modifica)
- Etichette ricette (veg, vegan, gf, pesce, carne, maiale): nessun errore (i due "strutto" sono "piadina senza strutto").
- Formula delle calorie: Mifflin-St Jeor + fattori attività 1,2/1,375/1,55/1,725, deficit 10% ricomposizione, proteine 2 g/kg: standard.
- Differenze kcal ≠ 4p+4c+9f nelle tabelle CREA: spiegate da fibre (2 kcal/g) e alcol (7 kcal/g).

## Global Constraints
- Valori CREA prima, banca dati svizzera dove CREA manca; nessun dato USDA.
- Una ricetta: kcal e macro uguali (±10%) a quelli calcolati dai suoi ingredienti, quando gli ingredienti hanno dati per almeno il 90% dei grammi.
- Ogni ingrediente di ricetta ha un collegamento (niente "nessun dato"), con stato giusto (crudo/cotto).

## Review Focus
1. Un piano generato dopo il ricalcolo resta nelle calorie obiettivo (porzioni scalate su r.k nuovi).
2. Testi di ricette e consigli che citano numeri (kcal, grammi di proteine) coerenti con i valori nuovi.
3. Cibi del calcolatore senza tabella: kcal coerenti con i loro macro (Atwater ±15%).
4. Porzioni del calcolatore plausibili (nessun "piatto" da 5 g o "bicchiere" da 2 kg).
5. La ricetta vegana resta vegana anche nel nome degli ingredienti.

---

### Task 1: ingredienti senza dati o nello stato sbagliato
**Files:** `tools/nutr_map.py`, `src/app.html` (porridge-mela); Test `tools/test.cjs`.
- [ ] Test `controllo: ogni ingrediente ha dati` — ogni ricetta (non 'mia') ha `recipeMacros(r).cov >= .9`; `ING_CREA` non ha valori `null`.
- [ ] Test `controllo: collegamenti con lo stato giusto` — `Polpo cotto` composizione con peso crudo equivalente > 100 g; `Formaggio a fette light` → `ch558`; tortillas e pesce spada collegati.
- [ ] Correzioni: Tortillas di mais → `[['000260', 60]]`; Tortillas integrali → `000590`; Pesce spada → `123500` (tonno, il più simile); Polpo cotto → `[['127150', 160]]` (perde ~40% d'acqua); Formaggio a fette light → `ch558`; porridge-mela vegana: ingrediente "Bevanda di soia".
- [ ] Build, test, commit.

### Task 2: macro delle ricette dagli ingredienti
**Files:** `src/app.html` (`R`), `tools/recipe_report.cjs`; Test.
- [ ] Test `controllo: ricette entro il 10% dagli ingredienti` (stesso schema del test esistente, soglia .1).
- [ ] Per ogni ricetta fuori soglia: p/c/f = valori calcolati (`recipeMacros`, arrotondati a 1 g); se una differenza enorme indica una quantità sbagliata nel testo, correggere la quantità (Ruling).
- [ ] Test `controllo: numeri nei consigli coerenti` — ogni "circa N kcal" o "N g di proteine" nei campi `h` delle ricette entro il 15% dei valori della ricetta.
- [ ] Verifica: piani generati (onni/veg/vegan, sf on/off) entro ±5% delle kcal obiettivo (test esistenti `proteine piano …`).
- [ ] Build, suite, commit.

### Task 3: calcolatore
**Files:** `src/app.html` (`FOODS`), `tools/nutr_foods.py`; Test.
- [ ] Test `controllo: cibi senza tabella coerenti con i loro macro` — per `!f.crea`, |k − (4p+4c+9f+7·alcol)| ≤ 15% (alcol stimato per le bevande alcoliche dal nome: Birra, Vino, Spritz, Cocktail, Amaro/Liquore).
- [ ] Test `controllo: composizioni ≤ 105 g` — somma dei pesi delle composizioni di `FOOD_CREA` ≤ 105.
- [ ] Test `controllo: porzioni plausibili` — `por` tra 5 e 600 g (bevande fino a 500 ml), `pz` tra 1 e 400 g.
- [ ] Correzioni dei casi trovati (Gyros 103 g ecc.).
- [ ] Build, suite, commit.

### Task 4: valori per 100 g plausibili
**Files:** `tools/nutr_map.py` (`CREA_BAD`, `CH_FIX`); Test.
- [ ] Test `controllo: nessun valore fuori scala nei cibi usati` — per i codici usati dall'app: vitamina C ≤ 200 mg, sodio ≤ 2500 mg tranne salati/conserve/formaggi/salse, ferro ≤ 15 mg tranne cacao/legumi secchi/frattaglie, B12 ≤ 30 µg tranne fegato/molluschi, vitamina D ≤ 25 µg tranne pesce grasso.
- [ ] Correzione dei valori fuori scala trovati (in `CREA_BAD` se errore di scheda, in `CH_FIX` se abbinamento svizzero sbagliato).
- [ ] Build, suite, commit.

### Task 5: chiusura
- [ ] Revisione finale indipendente; un giro di correzioni RED→GREEN; merge in `main`, push, artifact.
