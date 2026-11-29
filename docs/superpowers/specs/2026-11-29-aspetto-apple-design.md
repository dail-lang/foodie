# Aspetto Apple (HIG) — design

**Richiesta (29/11/2026):** rifare l'aspetto con la skill apple-design (dickwu/apple-design-skill, linee guida
Apple HIG). La persona: "non mi piacciono anche i colori; sembra la classica app generata da AI. Esegui la skill".
Funzioni e dati invariati.

## Revisione (prima)
- 6 schede in basso (`tab-bars.md`: meno schede, al massimo 5 di default).
- Testo a 15 px; su iPhone lo standard è 17 pt (`typography.md`); campi sotto 16 px → Safari fa lo zoom.
- Logo grande in cima a ogni pagina (`branding.md`: non ripetere il logo, usare lo spazio per il contenuto).
- Nessun titolo grande per sezione (`toolbars.md`).
- Ricette: ricerca, "cosa hai in casa" e 9 filtri spingono le ricette sotto lo schermo.
- Palette crema/salvia/zafferano + font scaricati: uno dei look "da template" che la skill segnala; il verde
  significava sia "azione" sia "obiettivo raggiunto" (un colore = un significato, `color.md`).
- Barre piene invece che in vetro sopra il contenuto (`liquid-glass.md`).

## Scelte
- **Colori:** grigi di sistema iOS (sfondo #F2F2F7 / #000, superfici #FFF / #1C1C1E). Un solo colore per le azioni:
  l'arancio dell'icona di Foodie (#C9450C chiaro, 4,9:1 su bianco; #FF9248 scuro). Verde/giallo/rosso **solo** per lo
  stato (raggiunto / parziale / troppo o poco). Pranzo e grassi passano dal verde al turchese.
- **Testo:** font di sistema (SF su iPhone), corpo 17 px, numeri e titoli in SF Rounded (`ui-rounded`):
  il tratto riconoscibile, morbido come la mascotte. Niente maiuscolo forzato nelle etichette.
- **Navigazione:** 5 schede (Piano, Oggi, Ricette, Allenati, Consigli) in una barra in vetro sospesa; il Profilo
  dal pulsante tondo in alto a destra, come nelle app Apple.
- **Logo:** resta piccolo al centro della barra in alto (richiesta precedente della persona: "logo in centro"),
  ma a 28 px invece che a tutta altezza.
- **Titoli grandi** in ogni sezione; in Oggi "Oggi/Ieri" con la data sotto.
- **Ricette:** titolo con "+" a destra, ricerca subito, filtri su righe che scorrono di lato, "Cosa hai in casa?"
  apribile: la prima ricetta si vede intera all'apertura.
- **Superfici:** niente bordi e ombre, angoli 16 px; fogli (ricetta, nutrienti, consigli) che salgono dal basso
  sul telefono.
- Rispetta riduzione movimento, riduzione trasparenza e contrasto aumentato del sistema.

## Test
8 test "apple:" (5 schede + profilo, 17 px e campi ≥ 16 px, font di sistema, contrasti ≥ 4,5:1 in chiaro e scuro,
vetro, ricetta visibile, titolo grande ovunque, niente maiuscolo forzato).
