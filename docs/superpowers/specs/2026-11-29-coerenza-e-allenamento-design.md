# Coerenza dei dati e allenamento personalizzato — design

**Data:** 29/11/2026 · **Richiesta:** "Sistema tutto, la scheda falla personalizzata in base a quello che scrivo io sul
profilo e metti una sezione per i dolori così si adatta se qualcosa fa male" (approccio A scelto: schede costruite al
momento da una libreria di esercizi).

## Perché
La persona non vuole "errori banali": due parti dell'app non devono mai dire cose diverse sulla stessa cosa. Il controllo
del 29/11 ha trovato tre punti in cui succede, e una sezione Allenati uguale per tutti mentre il resto dell'app è
personalizzato sul profilo (skinny fat, senza maiale, valori italiani).

## Obiettivi
1. **Calorie e macro del calcolatore dalle tabelle CREA** (banca dati svizzera dove CREA non ha l'alimento), coerenti con
   vitamine e minerali dello stesso cibo; crudo e cotto distinti; niente valori USDA citati o usati.
2. **Un solo sistema "fonte di…"**: le etichette dei nutrienti (ricette, fogliolina, filtro Superfood, "Fonte di" nel
   calcolatore, modalità Superfood del piano) calcolate dai valori veri.
3. **Fibre del Voto del giorno in grammi**, con lo stesso obiettivo della schermata Nutrienti.
4. **Schede di allenamento costruite dal profilo** (livello, dove, giorni, minuti, obiettivo, sesso, età).
5. **Dolori**: zona + intensità; gli esercizi si adattano; pulsante "Mi fa male" durante l'allenamento.

## Non obiettivi
- Nessuna generazione con intelligenza artificiale online: tutto offline e prevedibile.
- Nessuna diagnosi: per i dolori l'app adatta gli esercizi e consiglia medico o fisioterapista, non cura.
- Niente video degli esercizi, niente periodizzazione oltre ai suggerimenti di progressione già presenti.

## Anti-obiettivi (sarebbe un fallimento anche se "funziona")
- Un esercizio che carica una zona dolorante compare comunque nella scheda.
- Una scheda che non sta nei minuti scelti, o che chiede attrezzi che la persona non ha.
- Due schermate che mostrano numeri diversi per lo stesso cibo o lo stesso nutriente.
- Il calcolatore che cambia calorie a un cibo senza che il nome dica se è crudo o cotto.

## Approcci considerati (allenamento)
- **A — scelto: schede costruite al momento** da una libreria di esercizi etichettati (movimento, attrezzi, livello,
  articolazioni caricate). Copre ogni combinazione, offline, testabile.
- B — una decina di schede scritte a mano e scelta della più vicina: più semplice, ma molte combinazioni scoperte
  (es. 4 giorni, casa con manubri, 30 minuti) e i dolori richiederebbero comunque una tabella di sostituzioni.
- C — generazione con AI online: scartata (non offline, risultati imprevedibili, nessun controllo sulla sicurezza).

## 1. Calcolatore: valori CREA
- La build (`tools/nutr_data.py`) legge da ogni scheda CREA anche **energia (kcal), proteine, carboidrati disponibili,
  lipidi** (fibre già presenti) e li mette nell'alimento di NUTDB (`m:[kcal,p,c,f]`); per gli alimenti svizzeri gli stessi
  campi dalla banca dati svizzera.
- Per ogni cibo del calcolatore collegato (`FOOD_CREA`, codice o composizione per 100 g) kcal/p/c/f/fibre per 100 g
  vengono **calcolati da quei valori** e sostituiscono i numeri scritti a mano. Cibi senza collegamento (prodotti di
  marca, fast food delle catene, proteine in polvere) tengono il valore medio da etichetta, dichiarato come tale.
- **Crudo e cotto**: il nome dice lo stato. Carne, pesce, legumi e verdure di default **cotti** (come si mangiano), con il
  collegamento al codice CREA cotto quando esiste; dove serve si aggiunge la voce cruda ("Petto di pollo crudo"). Pasta e
  riso mantengono le due voci già esistenti ("peso da crudo" / "cotto").
- **Piatti composti**: ingredienti nello stato in cui sono nel piatto (riso cotto, non crudo), pesi che sommano ~100 g.
- **Controllo in build**: elenco dei cibi la cui energia cambia più del 25% rispetto a prima, rivisto a mano uno per uno;
  le differenze restanti sono spiegate (es. cambio crudo → cotto) o corrette nel collegamento.
- Testi: "Stime da tabelle CREA e USDA" → "Valori CREA (banca dati svizzera dove mancano)" ovunque (calcolatore, tabella
  proteine, commento dei dati).
- Le porzioni (grammi di "un piatto", "un pezzo"…) non cambiano.

## 2. "Fonte di…" dai valori veri
- Una ricetta o un cibo è **fonte** di un nutriente se **una porzione** copre almeno il **15% del fabbisogno LARN** del
  profilo (stessi fabbisogni della schermata Nutrienti). Corrispondenze: fibre→fib, vitC→vC, potassio→kk, calcio→ca,
  ferro→fe, magnesio→mg, folati→fol, B12→b12, omega3→o3, vitD→vD, zinco→zn, iodio→i.
- "Antiossidanti" e "Fermenti vivi" non sono misurati da nessuna tabella: restano dalle etichette scritte a mano.
- Si ricalcola all'avvio e quando cambia il profilo. Tutti gli usi attuali (`r.mi`, fogliolina, filtro "Superfood (5+
  nutrienti)", "Nutrienti chiave" nella scheda ricetta, "Fonte di" nel calcolatore, copertura e scelta del piano Superfood)
  leggono questa stessa lista.
- Rischio da verificare: la modalità Superfood chiede un numero minimo di pasti "fonte" a settimana per nutriente
  (`NUTR.w`). Con le liste calcolate alcuni minimi potrebbero diventare irraggiungibili o troppo facili: il costruttore li
  controlla su piani generati con diete onnivora, vegetariana e vegana e li corregge se serve, senza rompere i test del piano.

## 3. Fibre del Voto del giorno
- La parte "Fibre" del voto usa i **grammi** di fibre della giornata rispetto all'obiettivo LARN (stesso numero della
  schermata Nutrienti), al posto del conteggio dei pasti ricchi di fibre: punti = 15 × min(1, grammi / obiettivo)
  (oggi: 5 punti per pasto ricco di fibre, massimo 15). L'etichetta mostra i grammi (es. "Fibre 18/30 g").

## 4. Allenamento personalizzato
**Profilo, nuova sezione "Allenamento"** (valori di partenza tra parentesi):
- Livello: principiante (< 6 mesi) · intermedio · esperto (principiante)
- Dove: casa senza attrezzi · casa con manubri o elastici · palestra (casa senza attrezzi)
- Giorni a settimana: 2 · 3 · 4 · 5 (3)
- Minuti per allenamento: 30 · 45 · 60 · 75 (45)
- Già presenti e usati: obiettivo (`ricomp` ricomposizione, `giu` dimagrire, `su` massa, altrimenti mantenere), sesso, età.

**Libreria di esercizi** (~60): per ciascuno id, nome, movimento (squat, cerniera d'anca, monopodalico, spinta
orizzontale, spinta verticale, tirata orizzontale, tirata verticale, glutei, core, spalle laterali, braccia, polpacci),
attrezzi (nessuno / manubri o elastici / palestra), livello minimo, **articolazioni caricate con intensità**
(schiena bassa, ginocchia, spalle, polsi, gomiti, collo, anche, caviglie: 0 nessuna, 1 poco, 2 molto), spiegazione, e
variante più facile/difficile.

**Costruzione della scheda:**
- Suddivisione per giorni: 2–3 → total body A/B (alternate); 4 → parte alta / parte bassa ×2; 5 → alta, bassa, alta,
  bassa, total body. Calendario: 2 = lun, gio; 3 = lun, mer, ven; 4 = lun, mar, gio, ven; 5 = lun, mar, mer, ven, sab;
  camminata in un giorno libero.
- Numero di esercizi dai minuti (30 → 4, 45 → 5, 60 → 6, 75 → 7, contando riscaldamento e recupero); serie dal livello
  (principiante 2–3, intermedio 3, esperto 3–4 sui fondamentali).
- Ripetizioni dall'obiettivo: ricomposizione e massa 6–12 sui fondamentali, dimagrire e mantenere 8–15; recuperi coerenti.
- Ogni sessione copre i movimenti fondamentali della sua suddivisione prima degli accessori; con obiettivo
  ricomposizione (skinny fat) tra gli accessori hanno precedenza spalle laterali e dorso.
- Solo esercizi con attrezzi disponibili e livello adatto; scelta deterministica (stesso profilo → stessa scheda).
- Il riassunto in Allenati dice su cosa si basa ("3 giorni · 45 min · casa con manubri · principiante") con un
  collegamento al Profilo per cambiarlo.

**Dolori:**
- In Allenati, sezione "Ti fa male qualcosa?": zone (schiena bassa, ginocchia, spalle, polsi, gomiti, collo, anche,
  caviglie) e per ciascuna **lieve** o **forte**. Restano finché non tocchi "Passato".
- **Lieve**: esclusi gli esercizi che caricano molto (2) quella zona; al loro posto lo stesso movimento con carico ≤ 1;
  se non esiste, il movimento si sostituisce con un altro che non carica la zona.
- **Forte**: esclusi tutti gli esercizi che caricano la zona (≥ 1); avviso di farla vedere a un medico o fisioterapista e di
  fermarsi se il dolore aumenta.
- Durante l'allenamento guidato, su ogni esercizio "**Mi fa male**": chiede la zona (proposta quella più caricata
  dall'esercizio), la segna come lieve e cambia subito l'esercizio con l'alternativa.
- Ogni esercizio sostituito mostra "Cambiato per: ginocchia".

**Compatibilità:** lo storico delle serie resta legato all'esercizio (id della libreria); gli esercizi delle vecchie
schede casa/palestra vengono collegati al loro id nuovo, così i suggerimenti di carico non si perdono. Un allenamento in
corso della vecchia versione si può riprendere o scartare. Riscaldamento, stretching, timer e suggerimenti di
progressione restano come ora.

## Vincoli
- App a file singolo, offline, italiano, senza maiale; nessun dato USDA.
- Aspetto Apple appena rifatto: nuovi controlli con i componenti esistenti (`.seg`, `.chip`, `.btn`).
- Tutti i test attuali restano verdi; nuovi test per ogni punto sopra.

## Controllo del costruttore
Letto dall'autore come chi deve costruirlo (nessun revisore esterno): risolti i nomi degli obiettivi nel codice, la
formula delle fibre e il rischio sui minimi della modalità Superfood.

## Lasciato al costruttore
- La scelta precisa dei ~60 esercizi e delle loro varianti, purché rispettino le etichette sopra.
- Il testo esatto delle spiegazioni e degli avvisi, nel tono dell'app.
- Come presentare la scelta della zona nel pulsante "Mi fa male" (foglio dal basso o riga di chip).
