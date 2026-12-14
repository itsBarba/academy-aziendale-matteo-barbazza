# CLAUDE.md

App d'esame **"Academy aziendale: gestione di percorsi formativi interni"** (simulazione esame 002).
Rispondi sempre in **italiano**.

- Traccia: `traccia_prova/traccia.md` (testo del PDF nella stessa cartella).
- Piano a fasi e decisioni prese: `docs/piano.md`. Leggilo prima di iniziare una fase e spunta le caselle a fase finita.
- Progetto di riferimento: `progetto_simile/app-permessi-ultimate/` (stesso stack, struttura simile). Si riprende e si adatta liberamente, ma **ogni volta che ne riprendi un file o una funzione dillo in chat**. Non modificarlo.

## Stack

- **DB**: PostgreSQL 17 + pgAdmin 4, in Docker (`docker-compose.yml` in root, credenziali in `.env`).
  - Progetto compose `simulazione-academy-aziendale` (container `simulazione-academy-aziendale-postgres` e `-pgadmin`). DB `academy`, utente `utente_app`, porte `127.0.0.1:5433` (Postgres) e `127.0.0.1:5051` (pgAdmin, senza login, server "academy (Docker)" già configurato).
  - `db/schema.sql` e `db/seed.sql` girano solo con il volume vuoto: per ripartire da zero `docker compose down -v && docker compose up -d`.
  - La password in `DATABASE_URL` di `api/.env` deve coincidere con `POSTGRES_PASSWORD` del `.env` in root.
- **API**: Node.js, Express 5, ESM, JavaScript, driver `pg`, `bcryptjs`, `jsonwebtoken`. Avvio con `cd api && npm run dev`.
- **Web**: React 19 + Vite 8, JavaScript (niente TypeScript), React Router 8 (si importa da `"react-router"`). Avvio con `cd web && npm run dev` (porta 5173), proxy `/api` verso `API_URL` o `http://localhost:3000`.
  - UI: **shadcn/ui** (base Radix, preset nova, `tsx: false`, `components.json`) su **Tailwind CSS v4**. Componenti in `src/components/ui/` (generati: si aggiungono con `npx shadcn@latest add <nome>`, non si scrivono a mano), `cn` dal pacchetto `cn` (`src/lib/utils.js`), icone `lucide-react`, font Geist. Alias `@` → `src` (`vite.config.js` e `jsconfig.json`).
  - Palette in `src/index.css` (`:root`, niente tema scuro): primary verde `#24633E`, secondary ocra `#D4A24C`, accent ocra chiaro `#F3E6C8`, sfondo `#F7F6F2`, card bianche, testo `#262626`, destructive `#B42318`. Niente CSS scritto a mano: classi Tailwind e variabili del tema (`bg-primary`, `text-muted-foreground`, ...).
- **Test API**: `api/mock/mock.http` (estensione REST Client di VS Code).
- Git, ramo `main`, pubblicato (pubblico) su https://github.com/itsBarba/academy-aziendale-matteo-barbazza (remoto `origin`). `.gitignore` esclude `node_modules/`, `.env`, `dist/` e `progetto_simile/` (il progetto di riferimento non va nel repository). Commit solo quando l'utente lo chiede.

## Struttura

```
api/      server.js + src/{config,routes,controllers,services,repositories,middlewares,utils}
db/       schema.sql, seed.sql, pgadmin/servers.json
web/      src/{api.js,App.jsx,main.jsx,index.css,lib/,components/{ui/,...},pages/}
docs/     piano.md e documentazione
```

Backend a livelli, come nel progetto di riferimento: routes → controllers (leggono `req`, scrivono `res`) → services (validazione e regole, lanciano `ErroreHttp`) → repositories (solo SQL parametrizzato).

## Dominio (sintesi, dettagli in `docs/piano.md`)

- Ruoli: `Dipendente`, `Referente`.
- Tabelle: `utenti`, `categorie`, `corsi`, `assegnazioni_corsi`.
- Stati salvati di un'assegnazione: `Assegnato`, `Completato`, `Annullato`. **`Scaduto` è calcolato** in lettura (`Assegnato` con scadenza < oggi).
- Registrazione pubblica (crea sempre un `Dipendente`). I referenti vengono solo dal seed.

## Stato

- Fatti: Docker, schema, seed, endpoint utenti (`/api/utenti/register`, `/login`, `/me`, `/dipendenti`), categorie (`GET /api/categorie`), corsi (`/api/corsi`, solo referenti), assegnazioni (`/api/assegnazioni-corsi`) e statistiche (`GET /api/statistiche/academy`, solo referenti), con `mock.http`. Backend completo.
- `utils/validazione.js` ha `isAssente` e `leggiIdFiltro(valore, nome)` per i filtri in query string.
- `mock.http` va eseguito dall'alto: gli id vengono presi dalle risposte (`login`, `corsiNonAttivi`, `corsiInformaticaAttivi`, `nuovoCorso`, `nuovaAssegnazione`) e le date da `$localDatetime`.
- Frontend, Fase 7 fatta:
  - `App.jsx`: utente da `localStorage`, `gestisciLogin`, `esci`, `soloPer(ruolo, pagina)`. Rotte `/login`, `/registrazione`; dentro `Layout`: `/` (dashboard per ruolo), Dipendente `/miei-corsi`, Referente `/corsi`, `/assegnazioni`, `/dipendenti`, `/statistiche`; `*` → `/`.
  - `pages/Login.jsx`, `pages/Registrazione.jsx`: card centrata in `components/PaginaAccesso.jsx`, `fetch` diretta (un 401 lì vuol dire credenziali sbagliate), registrazione + login automatico.
  - `components/Layout.jsx` (barra in alto, menu dall'oggetto `MENU` per ruolo, nome e ruolo, Esci; senza utente → `/login`), `components/SoloRuolo.jsx` (ruolo sbagliato → `/`).
  - `pages/DashboardDipendente.jsx` (schede da completare/scaduti/completati + prossime scadenze), `pages/DashboardReferente.jsx` (corsi attivi, da completare, scadute, completate + elenco scadute). Le schede linkano con `?stato=...`: le pagine delle Fasi 8-9 devono leggerlo come filtro iniziale.
  - Componenti comuni: `MessaggioErrore` (Alert rosso), `TitoloPagina` (h1 + descrizione + bottoni a destra), `SchedaNumero`, `BadgeStato` (colori in `src/stati.js`: Assegnato ocra chiaro, Completato verde, Scaduto rosso, Annullato grigio). `formato.js`: `formattaData`, `formattaMese`. `api.js`: `chiamaApi`.
  - Schema delle pagine riservate: stati `errore`/`inCaricamento`, `chiamaApi` in `useEffect`, "Caricamento..." e `MessaggioErrore`.
- Fase 8 fatta: `pages/MieiCorsi.jsx` (`/miei-corsi`).
  - Filtri nell'indirizzo con `useSearchParams` (`leggiFiltri`, `percorsoApi`); l'effetto dipende dalla stringa `percorso` e da un contatore `aggiornamento` (ricarica dopo un'azione), con flag `valida` contro le risposte vecchie. `setInCaricamento(true)` si fa negli eventi, non nell'effetto (lint `set-state-in-effect`).
  - Stato extra `da-completare` filtrato nel browser. Dettaglio in `Dialog`, conferma in `AlertDialog` (`preventDefault` sull'azione per tenerla aperta durante la chiamata). Dopo un'azione si ricarica anche in caso di errore, senza svuotare l'errore.
  - Componenti nuovi: `MessaggioSuccesso` (Alert verde), `Campo` (Label + controllo); `MessaggioErrore` accetta `className`. shadcn aggiunti: `table`, `dialog` (testi "Chiudi"), `alert-dialog`, `native-select` (per i filtri; il Select di Radix non accetta il valore vuoto).
- Fase 9, una parte alla volta. Fatta la parte 1: `pages/CatalogoCorsi.jsx` (`/corsi`), con lo stesso schema di filtri e ricarica di `MieiCorsi`; `components/FormCorso.jsx` (crea/modifica in un `Dialog`, `corso` null = nuovo). shadcn aggiunti: `textarea`, `checkbox`.
- Fatta la parte 2: `pages/Assegnazioni.jsx` (`/assegnazioni`, legge `?stato=`), `components/FormAssegnazione.jsx`. `STATI`, `isAperta`, `isInRitardo` ora stanno in `src/stati.js` (usati anche da `MieiCorsi`); `formato.js` ha `oggi()` (data locale `AAAA-MM-GG`).
- Fatta la parte 3: `pages/Dipendenti.jsx` (`/dipendenti`, ricerca nel browser, conteggi per stato, link a `/assegnazioni?dipendenteId=`). Fase 9 completa.
- Fase 10 fatta: `pages/Statistiche.jsx` (`/statistiche`), filtri `da`/`a` (`<input type="month">`), categoria e dipendente nell'indirizzo; tabella con barra `Progress` (shadcn aggiunto) e riga del totale; in caso di errore svuota le righe. `formato.js` ha `formattaPercentuale`. `PaginaInArrivo` eliminata.
- Fase 11 fatta: `README.md` in root; prova end-to-end delle API (116 controlli) e del frontend con Edge headless (`playwright-core` nella scratchpad, non nel progetto), tutto superato. Corretto: le azioni nelle tabelle di `Assegnazioni` e `MieiCorsi` uscivano dal riquadro, ora sono bottoni `size="icon-sm"` con `aria-label` e `title` (resta con il testo solo "Segna completato"). Con 7-8 colonne non usare bottoni con testo nelle righe.
- Fase 12 (deploy su Render) in corso: `api/scripts/migrate.js` applica i file di `api/migrations/` non ancora registrati nella tabella `migrazioni` (rilanciabile; `001_schema.sql` = `db/schema.sql` senza DROP, con `IF NOT EXISTS`). `api/scripts/seed.js` esegue `db/seed.sql` solo se `utenti` è vuota (`--forza` per ricaricare). Script `db:migrate`, `db:seed`, `--env-file-if-exists`, Node `>=22.9`. Start Command su Render: `npm run db:migrate && npm start`. Se cambi lo schema, aggiungi una nuova migrazione (`002_...sql`) e allinea `db/schema.sql`.
- Prossimo: resto della Fase 12. Prima della consegna `docker compose down -v && docker compose up -d` per togliere i dati di prova dell'utente (due `anna.gallo.<timestamp>`, corso "Divano di primo livello").

## Seed (`db/seed.sql`)

- Password di tutti: `Password123!`. Email `nome.cognome@azienda.example`.
- Referenti: `chiara.fontana`, `andrea.galli`. Dipendenti: `mario.rossi`, `giulia.verdi`, `luca.esposito`, `sara.colombo`, `paolo.ricci`, `francesca.greco`, `elena.marino` (senza assegnazioni).
- 5 categorie, 13 corsi: "Lotus Notes base" non attivo con assegnazioni (non eliminabile), "Tedesco base A1" non attivo senza assegnazioni, "Introduzione a Power BI" attivo senza assegnazioni (eliminabile).
- 35 assegnazioni, con date **relative a `current_date`** (`giorni_fa`, poi scadenza e completamento in giorni dopo l'assegnazione), su circa 5 mesi: 17 Completate (alcune in ritardo), 9 Assegnate aperte, 5 Scadute, 4 Annullate.
- Gli id di corsi e utenti non seguono l'ordine del file (`INSERT ... SELECT` con JOIN): nei test cercali per titolo o email.

## Regole di lavoro

- Si lavora **a fasi**: a fine fase fermati, riassumi cosa hai fatto e cosa hai ripreso dal vecchio progetto, e aspetta l'ok.
- Codice semplice. Commenti **pochi e concisi** (di solito una riga), solo dove il codice non si spiega da solo: il codice deve restare più visibile dei commenti. Niente blocchi di commento lunghi, niente cornici `// ----` decorative.
- Query sempre parametrizzate, mai `SELECT *`, mai password, hash o token nelle risposte o nei log.
- Validazione lato server di ogni input. Le regole di autorizzazione stanno nel backend, non basta nascondere i bottoni.
- Le rotte con percorso fisso vanno dichiarate prima di quelle con `/:id`.
- Le DATE escono come testo `AAAA-MM-GG` (`to_char` nel repository).
- Per i test non fermare il `npm run dev` dell'utente: usa un'istanza con `PORT=3001`, poi chiudila. Cancella gli eventuali dati di prova. Per provare il frontend: Vite su un'altra porta con `API_URL=http://localhost:3001` (es. `npx vite --port 5180 --strictPort --bypass-lock`: senza `--bypass-lock` Vite 8 si rifiuta di partire se è già acceso il `npm run dev` dell'utente).
- Quando aggiungi endpoint, aggiorna `api/mock/mock.http`.
- Se trovi problemi fuori dal compito, segnalali senza correggerli.
- Tieni aggiornati questo file e `docs/piano.md`.
