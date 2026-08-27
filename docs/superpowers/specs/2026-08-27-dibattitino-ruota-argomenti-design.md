# Design — Dibattitino: la ruota degli argomenti

Data: 2026-08-27 · Stato: prima implementazione · content-tool

## Problema
Serve un posto — semplicissimo, da usare col telefono in mano — dove buttare gli
argomenti di un dibattito e farne uscire uno a caso. Chi esce si dibatte e **non
deve più uscire**: sparisce dalla ruota, e gli altri restano in gioco.

## Cosa fa (e cosa no)
- Aggiungere argomenti (anche incollando una lista: una riga = un argomento).
- Toccare la ruota → gira ~4 secondi → si ferma su un argomento e lo mostra grande.
- L'argomento estratto **esce dalla ruota** e finisce nella lista "Già usciti".
- Si può rimettere nella ruota un argomento (singolo o tutti: "Ricomincia il giro")
  ed eliminarne uno per sempre.
- **Non** c'è timer del dibattito, punteggio, storico delle serate o condivisione
  pubblica: è uno strumento interno allo spazio di lavoro, come il resto dell'app.

## Modello dati
Un solo modello nuovo, workspace-scoped come tutto il resto:

```prisma
model DebateTopic {
  id          String    @id @default(cuid())
  workspaceId String
  text        String
  createdAt   DateTime  @default(now())
  extractedAt DateTime? // null = nella ruota; valorizzato = già uscito
  @@index([workspaceId, extractedAt])
}
```

"Estratto" è uno stato (`extractedAt`), non una cancellazione: rimettere un
argomento nella ruota è un `update`, e il giro si azzera con un solo `updateMany`.

## Struttura
- `src/lib/dibattitino-wheel.ts` — **puro e client-safe**: geometria degli spicchi,
  colori, rotazione di arrivo, etichette, parsing dell'input. Nessun import di `db`,
  così il client non si trascina PrismaClient (stessa convenzione di `class-format.ts`).
- `src/lib/dibattitino.ts` — accesso ai dati (liste, aggiunta, estrazione, ripristino,
  eliminazione), sempre via `scopedWhere(workspaceId)`.
- `src/app/(app)/dibattitino/{page,loading,actions}.tsx` — pagina server + server action.
- `src/components/dibattitino/{wheel,topics-panel}.tsx` — la ruota e le liste (client).

## Decisioni sulla ruota
- **Angoli**: 0° = ore 12, dove sta la lancetta; positivo in senso orario.
  `spinTarget()` ritorna una rotazione **assoluta e sempre crescente**, così
  l'animazione CSS interpola in avanti e la ruota non torna mai indietro.
  `landedIndex()` è il suo inverso ed è ciò che i test verificano.
- **Chi decide il vincitore**: lo sceglie il client (per far partire subito
  l'animazione), ma l'estrazione la conferma il server con un `updateMany` su
  `extractedAt: null` — se qualcun altro l'ha già estratto da un altro telefono la
  girata non vale e si vede un errore, invece di due dibattiti sullo stesso tema.
- **Etichette**: con pochi spicchi il testo segue il bordo (`tangential`), così
  l'argomento sotto la lancetta si legge **sempre dritto**; con spicchi stretti va
  dal bordo verso il centro (`radial`); oltre 24 argomenti restano solo i colori e
  il testo lo dice il popup del risultato.
- **Un solo argomento rimasto**: il centro dello spicchio è in alto (`sliceCenter`),
  altrimenti l'unica etichetta resterebbe capovolta in basso.
- **Colori**: i 5 pastelli del `DESIGN.md`, con un salto quando l'ultimo spicchio
  finirebbe accanto al primo con lo stesso colore.

## Telefono
Bersaglio unico e grande: si tocca **la ruota intera**, non un bottone piccolo.
Vibrazione breve alla partenza e doppia all'arrivo (dove il telefono la supporta).
Il risultato è una card in sovraimpressione con "Continua" e "Rimettilo nella ruota"
(annulla l'estrazione se è partita per sbaglio).

## Messa in produzione
La migration `20260827093000_dibattitino_debate_topic` è additiva ma **non viene
applicata dal build di Vercel** (`prisma generate && next build`): va lanciata a mano
una volta, `npx prisma migrate deploy` con `DIRECT_URL` del database.
