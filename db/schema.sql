-- Academy aziendale: schema del database (PostgreSQL 17).
-- Elimina e ricrea le tabelle: cancella tutti i dati.

BEGIN;

DROP TABLE IF EXISTS assegnazioni_corsi;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie;
DROP TABLE IF EXISTS utenti;

CREATE TABLE utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    -- salvata sempre in minuscolo, così UNIQUE non distingue le maiuscole
    email          VARCHAR(100) NOT NULL UNIQUE
                   CHECK (position('@' IN email) > 1 AND email = lower(email)),
    password_hash  VARCHAR(255) NOT NULL,
    ruolo          VARCHAR(20)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Referente')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE categorie (
    categoria_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome         VARCHAR(50) NOT NULL UNIQUE CHECK (btrim(nome) <> '')
);

CREATE TABLE corsi (
    corso_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo       VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione  TEXT,
    categoria_id INTEGER      NOT NULL REFERENCES categorie (categoria_id),
    durata_ore   INTEGER      NOT NULL CHECK (durata_ore > 0),
    obbligatorio BOOLEAN      NOT NULL DEFAULT false,
    attivo       BOOLEAN      NOT NULL DEFAULT true
);

-- "Scaduto" non si salva: è un Assegnato con data_scadenza passata.
CREATE TABLE assegnazioni_corsi (
    assegnazione_id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- RESTRICT: un corso con assegnazioni non si può eliminare
    corso_id           INTEGER     NOT NULL REFERENCES corsi (corso_id) ON DELETE RESTRICT,
    dipendente_id      INTEGER     NOT NULL REFERENCES utenti (utente_id) ON DELETE CASCADE,
    data_assegnazione  DATE        NOT NULL DEFAULT current_date,
    data_scadenza      DATE        NOT NULL,
    stato              VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                       CHECK (stato IN ('Assegnato', 'Completato', 'Annullato')),
    data_completamento DATE,

    CONSTRAINT assegnazioni_scadenza_ck CHECK (data_scadenza >= data_assegnazione),
    CONSTRAINT assegnazioni_completamento_ck CHECK (data_completamento >= data_assegnazione),
    CONSTRAINT assegnazioni_stato_ck CHECK ((stato = 'Completato') = (data_completamento IS NOT NULL))
);

COMMIT;
