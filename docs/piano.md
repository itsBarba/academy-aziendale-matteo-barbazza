# Piano – Academy aziendale

Si lavora a fasi. A fine fase ci si ferma per la revisione, poi si spuntano le caselle.

## Avanzamento

- [x] Fase 0 – Documenti
- [x] Fase 1 – Inizializzazione (Docker, DB, scheletro API)
- [x] Fase 2 – Seed
- [x] Fase 3 – Autenticazione e utenti
- [x] Fase 4 – Categorie e corsi
- [x] Fase 5 – Assegnazioni
- [x] Fase 6 – Statistiche
- [x] Fase 7 – Frontend base (7a Login e Registrazione; 7b Layout, SoloRuolo, dashboard)
- [x] Fase 8 – Area dipendente
- [x] Fase 9 – Area referente (catalogo corsi, assegnazioni, dipendenti)
- [x] Fase 10 – Pagina statistiche
- [x] Fase 11 – Rifinitura
- [ ] Fase 12 – Deploy (facoltativa)

## Decisioni prese

| Tema | Decisione |
|---|---|
| Chi scrive | Claude scrive una fase alla volta, l'utente rivede |
| Stack | PostgreSQL 17 + pgAdmin in Docker; API Node.js (Express 5, ESM, JS); web React + Vite (JS); API e web con `npm run dev`; niente git |
| Registrazione | Pubblica: chi si registra diventa `Dipendente`. Il login è l'altra API pubblica. I referenti vengono solo dal seed. Nel README va scritto che la scelta va contro "nessuna API pubblica" della traccia |
| Categorie | Tabella `categorie` fissata dal seed, con FK nel corso; `GET /api/categorie` |
| Stato Scaduto | Non si salva: in lettura, `Assegnato` con scadenza < oggi diventa `Scaduto` (`CASE WHEN`) |
| Completamento | Il dipendente può completare anche uno Scaduto (in ritardo); un Annullato no |
| Modifica assegnazione | Corso (solo se attivo), dipendente e date, solo se Assegnato o Scaduto; altrimenti 409 |
| Duplicati | 409 se esiste già un'assegnazione aperta (Assegnato/Scaduto) dello stesso corso allo stesso dipendente |
| Statistiche | Mese = mese di `data_assegnazione`; le annullate escluse; completati = Completato; % = completati/assegnati |
| Test API | `api/mock/mock.http` (REST Client) |
| Dashboard | Pagina di riepilogo per ruolo, con link alle sezioni |
| Stile UI | shadcn/ui (base Radix, preset nova, `tsx: false`) con Tailwind CSS v4; niente CSS scritto a mano, niente tema scuro. Stile semplice |
| Palette | Verde `#24633E` (primary, testo bianco), ocra spento `#D4A24C` (secondary, testo scuro), ocra chiaro `#F3E6C8` (accent), sfondo bianco caldo `#F7F6F2`, card bianche, testo `#262626` e grigi neutri, rosso `#B42318` per errori. Niente marrone |
| Commenti | Pochi e brevi, secondo l'esempio di stile fornito dall'utente |

## Modello dati (`db/schema.sql`)

- `utenti`: `utente_id`, `nome`, `cognome`, `email` (UNIQUE; salvata trim + minuscolo, `CHECK (email = lower(email))`), `password_hash`, `ruolo` CHECK IN (`Dipendente`, `Referente`), default `Dipendente`, `data_creazione`.
- `categorie`: `categoria_id`, `nome` UNIQUE.
- `corsi`: `corso_id`, `titolo` NOT NULL (non vuoto), `descrizione`, `categoria_id` FK NOT NULL, `durata_ore` INTEGER CHECK > 0, `obbligatorio` BOOLEAN default false, `attivo` BOOLEAN default true.
- `assegnazioni_corsi`: `assegnazione_id`, `corso_id` FK (ON DELETE RESTRICT), `dipendente_id` FK utenti, `data_assegnazione` DATE default `current_date`, `data_scadenza` DATE, `stato` CHECK IN (`Assegnato`, `Completato`, `Annullato`), `data_completamento` DATE.
  - CHECK: scadenza ≥ assegnazione; completamento ≥ assegnazione; `Completato` ⇔ `data_completamento` presente.

## API (tutte sotto `/api`)

- **Utenti**: `POST /utenti/register` (pubblica, crea un Dipendente), `POST /utenti/login` (pubblica, JWT), `GET /utenti/me`, `GET /utenti/dipendenti` (Referente).
  - Utente in uscita: `{ id, nome, cognome, email, ruolo }`; login → `{ token, utente }`; dipendenti → `[{ id, nome, cognome, email }]` per cognome e nome.
  - Email con trim e minuscolo sia in registrazione sia nel login; password da 8 a 72 caratteri (limite di bcrypt); il ruolo mandato dal client viene ignorato.
- **Categorie**: `GET /categorie` (autenticati) → `[{ id, nome }]` per nome.
- **Corsi** (solo Referente): `GET /corsi?categoriaId=&attivo=`, `GET /corsi/:id`, `POST /corsi`, `PUT /corsi/:id`, `DELETE /corsi/:id` (409 se ha assegnazioni), `PUT /corsi/:id/disattiva`, `PUT /corsi/:id/attiva`.
  - Corso in uscita: `{ id, titolo, descrizione, categoria: { id, nome }, durataOre, obbligatorio, attivo, numeroAssegnazioni }` (`numeroAssegnazioni` serve al frontend per disabilitare "Elimina").
  - Corpo di POST/PUT: `{ titolo, descrizione?, categoriaId, durataOre, obbligatorio? }`. Titolo non vuoto (max 150), descrizione facoltativa (vuota → NULL, max 2000), categoria esistente, durata intera 1–1000, `obbligatorio` booleano (assente → false). `attivo` si cambia solo con attiva/disattiva; un corso nuovo è attivo.
  - Filtri: vuoti = assenti; `attivo` solo `true`/`false`, altrimenti 400. L'eliminazione intercetta l'errore 23503 della FK (`ON DELETE RESTRICT`) e risponde 409.
- **Assegnazioni** `/assegnazioni-corsi`:
  - `GET /`: il Dipendente vede solo le proprie, il Referente tutte. Filtri `stato` (validato tra i 4 valori; `Scaduto` diventa una condizione sulla data), `categoriaId`, `corsoId`, `scadenzaDa`/`scadenzaA`, `dipendenteId` (solo Referente).
  - `GET /:id`: 404 se è di un altro dipendente.
  - `POST /` (Referente): corso attivo, dipendente esistente con ruolo Dipendente, date valide, nessun duplicato aperto.
  - `PUT /:id` (Referente): corso, dipendente e date, solo se Assegnato o Scaduto.
  - `PUT /:id/completa`: solo il Dipendente proprietario, da Assegnato o Scaduto; `data_completamento = current_date`.
  - `PUT /:id/annulla` (Referente): da Assegnato o Scaduto.
  - `DELETE /:id` (Referente): eliminazione definitiva.
  - Assegnazione in uscita: `{ id, corso: { id, titolo, descrizione, durataOre, obbligatorio, attivo }, categoria: { id, nome }, dipendente: { id, nome, cognome, email }, dataAssegnazione, dataScadenza, stato, dataCompletamento }`, ordinate per data di assegnazione decrescente.
  - Corpo di POST/PUT: `{ corsoId, dipendenteId, dataAssegnazione, dataScadenza }`, tutti obbligatori (il frontend propone oggi come data di assegnazione).
  - Il dipendente vede solo le proprie: un suo `dipendenteId` nei filtri viene ignorato. Filtri vuoti = assenti; `scadenzaA` < `scadenzaDa` → 400.
  - In modifica si può tenere il corso attuale anche se nel frattempo è stato disattivato; passare a un altro corso non attivo → 409.
  - Completare un'assegnazione con data di assegnazione futura → 409 (lo blocca il CHECK del DB, errore 23514).
  - Lo stato `Scaduto` è calcolato in `STATO_CALCOLATO` (repository), usato sia nella SELECT sia nel filtro.
- **Statistiche** (Referente): `GET /statistiche/academy?mese=AAAA-MM | da=&a=, categoriaId=, dipendenteId=` → `[{ mese, categoria, numeroAssegnazioni, numeroCompletamenti, percentualeCompletamento }]`.
  - `mese`, `da`, `a` sono tutti `AAAA-MM`; `mese` vale come `da = a = mese`; `mese` insieme a `da`/`a` → 400; `a` < `da` → 400; `da` o `a` anche da soli.
  - Percentuale arrotondata a 2 decimali, come numero. Righe per mese e nome categoria; solo le combinazioni con almeno un'assegnazione non annullata.
- UPDATE condizionati (`AND stato = 'Assegnato'`): evitano doppi completamenti o annullamenti se arrivano due chiamate insieme.

## Codice da riprendere (`progetto_simile/app-permessi-ultimate/`)

- **Così com'è**: `docker-compose.yml`, `db/pgadmin/servers.json`, `.env.example`, `api/src/config/{env,db}.js`, `middlewares/{logChiamate,gestioneErrori}.js`, `utils/{ErroreHttp,password,token,validazione}.js`, `routes/index.js`, `server.js`; in `web/`: `api.js` (`chiamaApi`, commenti accorciati), `formato.js` (senza `formattaIstante`), `main.jsx`, `SoloRuolo.jsx`.
- **Adattati**: `middlewares/autenticazione.js` (`soloReferenti` e `soloDipendenti`), `utentiService/Repository` (email in minuscolo), `richieste*` diventano `assegnazioni*`, `categorie*`, `statisticheRepository` (GROUP BY mese+categoria con `count(*) FILTER`), e lato web `vite.config.js` (più Tailwind, alias `@`, `API_URL`), `App.jsx`, `Layout.jsx` (menu da un oggetto `MENU` per ruolo, Tailwind al posto di `Layout.css`), `Login.jsx`, `Registrazione.jsx` (con i componenti shadcn al posto dei CSS), `FormRichiesta.jsx` → `FormCorso.jsx` e `FormAssegnazione.jsx` (stesso form per POST e PUT, id convertiti con `Number`), `Statistiche.jsx` (filtri caricati una volta, chiave di riga composta, riga del totale, barra).
- **Non ripresi**: i residui shadcn del vecchio `web/` (`components/ui/`, `lib/utils.js`, `components.json`), rigenerati dalla CLI; i CSS a mano.
- **Hash bcrypt del seed** per `Password123!`: si riusano quelli già generati.

## Dettaglio delle fasi

**Fase 0 – Documenti**
- [x] `traccia_prova/traccia.md` (testo del PDF in markdown)
- [x] `CLAUDE.md` in root
- [x] `docs/piano.md`

**Fase 1 – Inizializzazione**
- [x] `docker-compose.yml` (progetto `simulazione-academy-aziendale`, porte 5433 e 5051), `.env.example`, `.env`, `.gitignore`
- [x] `db/schema.sql`, `db/pgadmin/servers.json`
- [x] scheletro di `api/`: `package.json`, `server.js`, `config`, `middlewares`, `utils`, `.env(.example)`
- [x] verifica: `docker compose up -d`, tabelle visibili in pgAdmin, l'API parte

**Fase 2 – Seed**
- [x] `db/seed.sql`, con date relative a `current_date`:
  - utenti: 2 referenti e ~7 dipendenti (uno senza assegnazioni);
  - categorie: 5;
  - corsi: ~12 (2 non attivi; uno attivo senza assegnazioni, per poter provare l'eliminazione);
  - assegnazioni: ~35, con tutti gli stati.
- [x] verifica con query in pgAdmin

**Fase 3 – Autenticazione e utenti**
- [x] register, login, me, dipendenti
- [x] `mock.http` con login dipendente/referente e i casi 400/401/409

**Fase 4 – Categorie e corsi**
- [x] CRUD, disattiva/attiva, filtri, 409 sull'eliminazione, 403 per il dipendente
- [x] `mock.http` aggiornato

**Fase 5 – Assegnazioni**
- [x] elenco con filtri e visibilità per ruolo, dettaglio, crea, modifica, completa, annulla, elimina
- [x] tutte le validazioni della traccia
- [x] `mock.http` aggiornato

**Fase 6 – Statistiche**
- [x] endpoint con filtri, verifica dei numeri sul seed
- [x] `mock.http` aggiornato

**Fase 7 – Frontend base**
- 7a
  - [x] Vite + React + React Router, Tailwind v4, shadcn (button, card, input, label, alert), `chiamaApi`
  - [x] decisione sullo stile e palette in `src/index.css`
  - [x] Login e Registrazione (card centrata, `PaginaAccesso`, `MessaggioErrore`), pagina provvisoria `Benvenuto` con Esci
- 7b
  - [x] `Layout` con menu per ruolo (barra in alto, `NavLink`, nome e ruolo, Esci), `SoloRuolo`
  - [x] Dashboard per ruolo (al posto di `Benvenuto`): schede numeriche cliccabili (`SchedaNumero`) e un elenco (prossime scadenze del dipendente, assegnazioni scadute per il referente)
  - [x] rotte di Fasi 8-10 già nel menu, con `PaginaInArrivo` come segnaposto
- Rotte: `/` dashboard; Dipendente `/miei-corsi`; Referente `/corsi`, `/assegnazioni`, `/dipendenti`, `/statistiche`. Le schede della dashboard linkano con `?stato=Assegnato|Scaduto|Completato`: le pagine delle Fasi 8 e 9 devono leggerlo (`useSearchParams`) come filtro iniziale.

**Fase 8 – Area dipendente**
- [x] "I miei corsi" (`/miei-corsi`, `pages/MieiCorsi.jsx`): tabella con titolo (+ "Obbligatorio"), categoria, durata, date, stato e completamento ("in ritardo" se dopo la scadenza)
- [x] filtri stato/categoria/scadenza dal-al nell'indirizzo (`useSearchParams`, `replace`), dettaglio in un `Dialog`, "Segna completato" con conferma in `AlertDialog`, messaggi di conferma ed errore
- Il filtro stato ha anche "Da completare (anche scaduti)" (`da-completare`): non è uno stato dell'API, si chiede l'elenco senza `stato` e si filtrano Assegnati e Scaduti nel browser.

**Fase 9 – Area referente**
- [x] catalogo corsi (`/corsi`, `pages/CatalogoCorsi.jsx`): tabella con descrizione, numero di assegnazioni e stato; filtri categoria/attivo nell'indirizzo; `components/FormCorso.jsx` in un `Dialog` per creare e modificare; disattiva ed elimina con conferma, attiva diretto; "Elimina" disabilitato se `numeroAssegnazioni > 0`
- [x] assegnazioni (`/assegnazioni`, `pages/Assegnazioni.jsx`): tabella con dipendente, corso e categoria, date, stato, completamento; filtri stato/dipendente/categoria/corso nell'indirizzo (legge `?stato=` della dashboard; cambiando categoria si toglie il corso, e il filtro corso propone solo quelli della categoria); `components/FormAssegnazione.jsx` in un `Dialog` (corsi attivi raggruppati per categoria, in modifica anche quello attuale se disattivato; data di assegnazione proposta = oggi); modifica e annulla solo sulle aperte, elimina su tutte, entrambe con conferma
- [x] elenco dipendenti (`/dipendenti`, `pages/Dipendenti.jsx`): ricerca per nome o email nel browser, conteggi da completare/scaduti/completati calcolati dalle assegnazioni, link a `/assegnazioni?dipendenteId=`

**Fase 10 – Pagina statistiche**
- [x] filtri mese/periodo (`da`/`a` con `<input type="month">`; un solo mese = stesso valore nei due), categoria e dipendente, nell'indirizzo; tabella mese/categoria/assegnati/completati/percentuale con barra `Progress` e riga del totale (`pages/Statistiche.jsx`, ripreso e adattato dal vecchio progetto)

**Fase 11 – Rifinitura**
- [x] README: avvio, credenziali di test, API, regole e scelte (registrazione pubblica contro "nessuna API pubblica"), stato del progetto
- [x] prova end-to-end di tutte le regole della traccia: script sulle API (116 controlli) e prova nel browser con Edge headless via `playwright-core` (28 passi, entrambi i ruoli, console pulita), su istanze di prova 3001/5180; dati di prova cancellati
- [x] correzioni emerse dalla prova: nelle tabelle di Assegnazioni e I miei corsi le azioni uscivano dal riquadro, ora sono bottoni a sola icona con `aria-label` e `title` ("Segna completato" resta con il testo)
- [x] aggiornamento di `CLAUDE.md`

**Fase 12 (facoltativa) – Deploy**
- [x] `api/scripts/migrate.js` (migrazioni in `api/migrations/`, tabella `migrazioni`, rilanciabile) e `api/scripts/seed.js` (solo su DB vuoto, `--forza` per ricaricare); `package.json` con `db:migrate`, `db:seed`, `--env-file-if-exists`, Node `>=22.9`
- [ ] URL con nome e cognome

## Verifica (per ogni fase backend)

- `docker compose down -v && docker compose up -d`: si riparte con schema e seed puliti.
- API di prova su `PORT=3001`; chiamate da `mock.http` o `curl` per:
  - i casi positivi;
  - 400 (validazioni);
  - 401 (senza token);
  - 403 (ruolo sbagliato);
  - 404 (assegnazione di un altro dipendente);
  - 409 (corso con assegnazioni, duplicato, corso non attivo, stato non modificabile).
- Frontend: prova nel browser con un utente per ruolo.
