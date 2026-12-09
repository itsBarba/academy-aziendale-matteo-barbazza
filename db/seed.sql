-- Academy aziendale: dati di test.
-- Tutti gli utenti hanno la password Password123! (hash bcrypt, costo 12).
-- Le date sono relative a current_date: gli stati restano coerenti in qualsiasi giorno.

BEGIN;

TRUNCATE assegnazioni_corsi, corsi, categorie, utenti RESTART IDENTITY CASCADE;

INSERT INTO utenti (nome, cognome, email, password_hash, ruolo) VALUES
  ('Chiara',    'Fontana',  'chiara.fontana@azienda.example',  '$2a$12$alvKs7gYG3Fm/CS6HPdAgOOHXaDVcOmHZng.yRuqSpkFMZYQht7bq', 'Referente'),
  ('Andrea',    'Galli',    'andrea.galli@azienda.example',    '$2a$12$V/hu0XnTK/.vMmNH6aQUkeIVq11UCUOMKi6ldYo6Yo/cPnCcsJK3.', 'Referente'),
  ('Mario',     'Rossi',    'mario.rossi@azienda.example',     '$2a$12$0.2lKXVy15CaZvFuKABmNO2jVrivKAMeXFb/EXAkGQMqfiLjNcPXG', 'Dipendente'),
  ('Giulia',    'Verdi',    'giulia.verdi@azienda.example',    '$2a$12$AmGQZhj4j2aOMNQ9e/CsuOYLzHbxe4G51ZOG7DAb22N4FXjmzFTIe', 'Dipendente'),
  ('Luca',      'Esposito', 'luca.esposito@azienda.example',   '$2a$12$F4y3zKQP0IZeaav07waANenMAJ6BPxjwqcTMsq8Z47vPR1iuIQKom', 'Dipendente'),
  ('Sara',      'Colombo',  'sara.colombo@azienda.example',    '$2a$12$TXrsMAO1kMSuf/1V05M1YeISdeNJxJG1/Iwfm7iEzw3BlPKhNiJEG', 'Dipendente'),
  ('Paolo',     'Ricci',    'paolo.ricci@azienda.example',     '$2a$12$9X53pOKYwLy.MlMK2wiYA.Tl5rSEhLzcFAFyPDf4Q6YxRu66zp6YW', 'Dipendente'),
  ('Francesca', 'Greco',    'francesca.greco@azienda.example', '$2b$12$InOkNyXBLhL7lE1X24JhzugGf8d1UfrR7rv6gr.FZdm.rkSjDJSKC', 'Dipendente'),
  ('Elena',     'Marino',   'elena.marino@azienda.example',    '$2a$12$/mh2BxA78z.l0hHM3qSk9.S.qErJCbQbaSfE/WUayF2BDiJgLKNpu', 'Dipendente');

INSERT INTO categorie (nome) VALUES
  ('Sicurezza'),
  ('Informatica'),
  ('Soft skill'),
  ('Lingue'),
  ('Compliance');

-- Power BI e Tedesco A1 non hanno assegnazioni (eliminabili); Lotus Notes e Tedesco A1 non sono attivi.
INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
SELECT v.titolo, v.descrizione, c.categoria_id, v.durata_ore, v.obbligatorio, v.attivo
FROM (VALUES
  ('Sicurezza generale dei lavoratori',   'Formazione generale D.Lgs. 81/08: concetti di rischio, danno, prevenzione e protezione.', 'Sicurezza',   4,  true,  true),
  ('Primo soccorso aziendale',            'Gestione delle emergenze sanitarie e tecniche di primo intervento.',                       'Sicurezza',   12, true,  true),
  ('Antincendio rischio medio',           'Prevenzione incendi, uso degli estintori e procedure di evacuazione.',                     'Sicurezza',   8,  true,  true),
  ('Excel avanzato',                      'Tabelle pivot, funzioni di ricerca, grafici dinamici e introduzione alle macro.',          'Informatica', 16, false, true),
  ('Cybersecurity awareness',             'Riconoscere phishing, gestire le password e proteggere i dati aziendali.',                 'Informatica', 3,  true,  true),
  ('Introduzione a Power BI',             'Importare dati, creare report e dashboard interattive.',                                  'Informatica', 10, false, true),
  ('Lotus Notes base',                    'Uso della posta e del calendario sul vecchio sistema aziendale.',                          'Informatica', 6,  false, false),
  ('Comunicazione efficace',              'Ascolto attivo, feedback e gestione delle conversazioni difficili.',                       'Soft skill',  6,  false, true),
  ('Gestione del tempo e delle priorità', 'Pianificazione delle attività, delega e gestione delle interruzioni.',                     'Soft skill',  4,  false, true),
  ('Inglese business B2',                 'Riunioni, e-mail e presentazioni in inglese in contesto lavorativo.',                      'Lingue',      30, false, true),
  ('Tedesco base A1',                     'Primi elementi di lingua tedesca per i rapporti con la sede di Monaco.',                   'Lingue',      20, false, false),
  ('GDPR e privacy',                      'Principi del Regolamento UE 2016/679 e trattamento corretto dei dati personali.',          'Compliance',  2,  true,  true),
  ('Codice etico e Modello 231',          'Valori aziendali, condotte vietate e canali di segnalazione.',                             'Compliance',  2,  true,  true)
) AS v(titolo, descrizione, categoria, durata_ore, obbligatorio, attivo)
JOIN categorie c ON c.nome = v.categoria;

-- giorni_fa: quanti giorni fa è stato assegnato; scadenza e completamento sono giorni dopo l'assegnazione.
-- Assegnato con scadenza passata = Scaduto. Elena Marino non ha assegnazioni.
INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento)
SELECT c.corso_id,
       u.utente_id,
       current_date - v.giorni_fa,
       current_date - v.giorni_fa + v.giorni_scadenza,
       v.stato,
       current_date - v.giorni_fa + v.giorni_completamento
FROM (VALUES
  ('mario.rossi@azienda.example',     'Sicurezza generale dei lavoratori',   150, 30,  'Completato', 12),
  ('mario.rossi@azienda.example',     'Cybersecurity awareness',             120, 30,  'Completato', 40),
  ('mario.rossi@azienda.example',     'Lotus Notes base',                    140, 30,  'Annullato',  NULL),
  ('mario.rossi@azienda.example',     'Excel avanzato',                      60,  45,  'Assegnato',  NULL),
  ('mario.rossi@azienda.example',     'Inglese business B2',                 90,  120, 'Assegnato',  NULL),
  ('mario.rossi@azienda.example',     'GDPR e privacy',                      20,  30,  'Assegnato',  NULL),

  ('giulia.verdi@azienda.example',    'Sicurezza generale dei lavoratori',   145, 30,  'Completato', 5),
  ('giulia.verdi@azienda.example',    'Primo soccorso aziendale',            100, 60,  'Completato', 50),
  ('giulia.verdi@azienda.example',    'Comunicazione efficace',              75,  30,  'Annullato',  NULL),
  ('giulia.verdi@azienda.example',    'Excel avanzato',                      40,  60,  'Assegnato',  NULL),
  ('giulia.verdi@azienda.example',    'GDPR e privacy',                      20,  30,  'Assegnato',  NULL),
  ('giulia.verdi@azienda.example',    'Cybersecurity awareness',             10,  30,  'Completato', 3),

  ('luca.esposito@azienda.example',   'Lotus Notes base',                    150, 30,  'Completato', 20),
  ('luca.esposito@azienda.example',   'Sicurezza generale dei lavoratori',   130, 30,  'Assegnato',  NULL),
  ('luca.esposito@azienda.example',   'Antincendio rischio medio',           110, 45,  'Completato', 30),
  ('luca.esposito@azienda.example',   'Gestione del tempo e delle priorità', 50,  30,  'Assegnato',  NULL),
  ('luca.esposito@azienda.example',   'Codice etico e Modello 231',          25,  30,  'Assegnato',  NULL),

  ('sara.colombo@azienda.example',    'Sicurezza generale dei lavoratori',   140, 30,  'Completato', 25),
  ('sara.colombo@azienda.example',    'Inglese business B2',                 135, 90,  'Completato', 95),
  ('sara.colombo@azienda.example',    'Comunicazione efficace',              80,  30,  'Completato', 15),
  ('sara.colombo@azienda.example',    'Excel avanzato',                      35,  60,  'Annullato',  NULL),
  ('sara.colombo@azienda.example',    'GDPR e privacy',                      20,  30,  'Completato', 2),
  ('sara.colombo@azienda.example',    'Primo soccorso aziendale',            5,   60,  'Assegnato',  NULL),

  ('paolo.ricci@azienda.example',     'Sicurezza generale dei lavoratori',   125, 30,  'Completato', 30),
  ('paolo.ricci@azienda.example',     'Cybersecurity awareness',             115, 30,  'Assegnato',  NULL),
  ('paolo.ricci@azienda.example',     'Antincendio rischio medio',           70,  45,  'Assegnato',  NULL),
  ('paolo.ricci@azienda.example',     'Gestione del tempo e delle priorità', 45,  30,  'Completato', 20),
  ('paolo.ricci@azienda.example',     'Codice etico e Modello 231',          25,  30,  'Completato', 10),
  ('paolo.ricci@azienda.example',     'Inglese business B2',                 15,  120, 'Assegnato',  NULL),

  ('francesca.greco@azienda.example', 'Sicurezza generale dei lavoratori',   100, 30,  'Completato', 8),
  ('francesca.greco@azienda.example', 'Primo soccorso aziendale',            95,  60,  'Annullato',  NULL),
  ('francesca.greco@azienda.example', 'Comunicazione efficace',              65,  30,  'Completato', 22),
  ('francesca.greco@azienda.example', 'Excel avanzato',                      30,  45,  'Completato', 28),
  ('francesca.greco@azienda.example', 'Codice etico e Modello 231',          25,  30,  'Assegnato',  NULL),
  ('francesca.greco@azienda.example', 'Gestione del tempo e delle priorità', 8,   30,  'Assegnato',  NULL)
) AS v(email, corso, giorni_fa, giorni_scadenza, stato, giorni_completamento)
JOIN utenti u ON u.email = v.email
JOIN corsi c  ON c.titolo = v.corso;

COMMIT;
