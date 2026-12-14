-- Tabelle dell'Academy (stesse di db/schema.sql, ma senza DROP: non cancella i dati).
-- IF NOT EXISTS: non fallisce sul database Docker, dove le tabelle ci sono già.

CREATE TABLE IF NOT EXISTS utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    email          VARCHAR(100) NOT NULL UNIQUE
                   CHECK (position('@' IN email) > 1 AND email = lower(email)),
    password_hash  VARCHAR(255) NOT NULL,
    ruolo          VARCHAR(20)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Referente')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categorie (
    categoria_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome         VARCHAR(50) NOT NULL UNIQUE CHECK (btrim(nome) <> '')
);

CREATE TABLE IF NOT EXISTS corsi (
    corso_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo       VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione  TEXT,
    categoria_id INTEGER      NOT NULL REFERENCES categorie (categoria_id),
    durata_ore   INTEGER      NOT NULL CHECK (durata_ore > 0),
    obbligatorio BOOLEAN      NOT NULL DEFAULT false,
    attivo       BOOLEAN      NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS assegnazioni_corsi (
    assegnazione_id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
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
