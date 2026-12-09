# Academy aziendale: gestione di percorsi formativi interni

Applicazione web full stack per l'Academy di un'azienda: i referenti creano i corsi, li organizzano per categoria e li assegnano ai dipendenti; i dipendenti consultano i propri corsi e le scadenze e li segnano come completati; i referenti vedono le statistiche di completamento per mese e categoria.

Simulazione della prova d'esame 002 (traccia in `traccia_prova/`).

## Funzionalità

| Ruolo | Pagine |
|---|---|
| Tutti | Login, registrazione (crea un Dipendente), dashboard per ruolo |
| Dipendente | **I miei corsi**: elenco con filtri per stato, categoria e scadenza; dettaglio del corso; "Segna completato" |
| Referente | **Corsi**: catalogo con filtri per categoria e stato, crea, modifica, disattiva/riattiva, elimina (solo se senza assegnazioni) |
| | **Assegnazioni**: elenco con filtri per stato, dipendente, categoria e corso; assegna (solo corsi attivi), modifica, annulla, elimina |
| | **Dipendenti**: elenco con ricerca e numero di corsi da completare, scaduti e completati |
| | **Statistiche**: assegnati, completati e percentuale per mese e categoria, con filtri per periodo, categoria e dipendente |

I filtri restano nell'indirizzo della pagina: le schede della dashboard aprono le pagine già filtrate (per esempio `/assegnazioni?stato=Scaduto`).

## Stack

- **Database**: PostgreSQL 17, con pgAdmin 4, in Docker.
- **API**: Node.js, Express 5 (ESM), driver `pg`, `bcryptjs` per le password, `jsonwebtoken` per l'autenticazione (JWT).
- **Web**: React 19 + Vite 8 (rendering lato client), React Router, shadcn/ui su Tailwind CSS v4.

## Requisiti

- Docker con Docker Compose
- Node.js 22 o successivo

## Avvio

1. **Variabili d'ambiente**
   - Copia `.env.example` in `.env` (root) e compila `POSTGRES_PASSWORD`, `PGADMIN_EMAIL`, `PGADMIN_PASSWORD`.
   - Copia `api/.env.example` in `api/.env` e compila `DATABASE_URL` (con la stessa password del punto prima) e `JWT_SECRET` (almeno 32 caratteri). I file `.env.example` contengono i comandi per generare valori casuali.
2. **Database**: dalla root
   ```bash
   docker compose up -d
   ```
   Al primo avvio vengono creati le tabelle (`db/schema.sql`) e i dati di prova (`db/seed.sql`). Per ripartire da zero: `docker compose down -v && docker compose up -d`.
3. **API**
   ```bash
   cd api
   npm install
   npm run dev
   ```
   L'API risponde su http://localhost:3000/api (controllo: `GET /api/salute`).
4. **Web**, in un altro terminale
   ```bash
   cd web
   npm install
   npm run dev
   ```
   L'applicazione è su **http://localhost:5173**. Vite inoltra le chiamate `/api` all'API (variabile `API_URL`, predefinita `http://localhost:3000`).

pgAdmin è su http://localhost:5051, senza login, con il server "academy (Docker)" già configurato.

## Credenziali di test

Password di tutti gli utenti: **`Password123!`**

| Ruolo | Email | Note |
|---|---|---|
| Referente | `chiara.fontana@azienda.example` | |
| Referente | `andrea.galli@azienda.example` | |
| Dipendente | `mario.rossi@azienda.example` | corsi in tutti gli stati, uno completato in ritardo |
| Dipendente | `giulia.verdi@azienda.example` | |
| Dipendente | `luca.esposito@azienda.example` | due corsi scaduti |
| Dipendente | `sara.colombo@azienda.example` | |
| Dipendente | `paolo.ricci@azienda.example` | due corsi scaduti |
| Dipendente | `francesca.greco@azienda.example` | |
| Dipendente | `elena.marino@azienda.example` | nessuna assegnazione |

## Dati iniziali

Il seed contiene 5 categorie, 13 corsi e 35 assegnazioni distribuite su circa cinque mesi. Le date sono calcolate rispetto al giorno in cui si crea il database, quindi scadenze e stati restano sensati in qualsiasi momento.

- Assegnazioni: 17 completate (alcune in ritardo), 9 da completare, 5 scadute, 4 annullate.
- "Lotus Notes base": non attivo, con assegnazioni (non si può eliminare).
- "Tedesco base A1": non attivo, senza assegnazioni.
- "Introduzione a Power BI": attivo, senza assegnazioni (si può eliminare).

## Test delle API

`api/mock/mock.http` contiene le chiamate a tutti gli endpoint, con i casi di errore (400, 401, 403, 404, 409). Si usa con l'estensione **REST Client** di VS Code e va eseguito dall'alto: token e id vengono presi dalle risposte precedenti.

## API

Tutte sotto `/api`. Le risposte di errore hanno la forma `{ "errore": "messaggio" }`.

| Metodo e percorso | Chi | Descrizione |
|---|---|---|
| `POST /utenti/register` | pubblica | Registrazione; crea sempre un Dipendente |
| `POST /utenti/login` | pubblica | Login, restituisce `{ token, utente }` |
| `GET /utenti/me` | autenticati | Utente corrente |
| `GET /utenti/dipendenti` | Referente | Elenco dei dipendenti |
| `GET /categorie` | autenticati | Elenco delle categorie |
| `GET /corsi?categoriaId=&attivo=` | Referente | Catalogo con filtri |
| `GET /corsi/:id` | Referente | Dettaglio di un corso |
| `POST /corsi`, `PUT /corsi/:id` | Referente | Crea e modifica un corso |
| `PUT /corsi/:id/disattiva`, `PUT /corsi/:id/attiva` | Referente | Disattiva e riattiva |
| `DELETE /corsi/:id` | Referente | Elimina (409 se ha assegnazioni) |
| `GET /assegnazioni-corsi?stato=&categoriaId=&corsoId=&dipendenteId=&scadenzaDa=&scadenzaA=` | autenticati | Il Dipendente vede solo le proprie, il Referente tutte |
| `GET /assegnazioni-corsi/:id` | autenticati | Dettaglio (404 se è di un altro dipendente) |
| `POST /assegnazioni-corsi`, `PUT /assegnazioni-corsi/:id` | Referente | Assegna e modifica |
| `PUT /assegnazioni-corsi/:id/completa` | Dipendente | Completa una propria assegnazione |
| `PUT /assegnazioni-corsi/:id/annulla` | Referente | Annulla |
| `DELETE /assegnazioni-corsi/:id` | Referente | Elimina definitivamente |
| `GET /statistiche/academy?mese=` oppure `?da=&a=`, `&categoriaId=&dipendenteId=` | Referente | Assegnati, completati e percentuale per mese e categoria |

L'autenticazione usa un token JWT nell'intestazione `Authorization: Bearer <token>`, valido un'ora. Il logout avviene nel browser, cancellando il token.

## Regole e scelte

- **Registrazione pubblica.** La traccia dice "Nessuna API pubblica prevista", ma chiede anche la registrazione degli utenti: per questo `register` e `login` sono le uniche API pubbliche. La registrazione crea sempre un **Dipendente** e ignora qualsiasi ruolo mandato dal client; i referenti esistono solo nel seed.
- **Stato Scaduto.** Nel database si salvano solo `Assegnato`, `Completato` e `Annullato`. `Scaduto` si calcola in lettura: un'assegnazione `Assegnato` con la scadenza passata. Così non serve un processo che aggiorni gli stati ogni giorno.
- **Completamento.** Solo il dipendente a cui è assegnato il corso può completarlo, anche dopo la scadenza (risulta "in ritardo"); un'assegnazione annullata non si può completare. La data di completamento è quella del giorno.
- **Modifica e annullamento** solo per le assegnazioni aperte (Assegnato o Scaduto). Non si può avere due volte lo stesso corso aperto per lo stesso dipendente.
- **Corsi non attivi**: non vengono proposti per nuove assegnazioni e il backend le rifiuta (409). In modifica si può tenere il corso attuale anche se nel frattempo è stato disattivato.
- **Statistiche**: il mese è quello di assegnazione; le assegnazioni annullate non sono contate; percentuale = completati / assegnati, con due decimali.
- **Sicurezza**: ogni regola è controllata nel backend, non solo nascosta nell'interfaccia; query SQL sempre parametrizzate; password salvate con bcrypt; email salvate in minuscolo e uniche. Le porte di PostgreSQL e pgAdmin sono aperte solo su `127.0.0.1`.

## Struttura

```
api/        server.js e src/ a livelli: routes → controllers → services → repositories
            (più config, middlewares, utils); mock/mock.http per i test
db/         schema.sql, seed.sql, configurazione di pgAdmin
web/        src/pages (una per pagina), src/components (comuni e ui/ di shadcn), api.js
docs/       piano.md: fasi di lavoro e decisioni prese
```

## Stato del progetto

Tutti i casi d'uso della traccia sono implementati, nel backend e nel frontend. Prima della consegna sono stati provati:

- tutte le regole su autorizzazioni, validazioni e stati, con uno script sulle API;
- tutte le pagine nel browser, con un utente per ruolo.

Il deploy (facoltativo) non è stato fatto.
