import { pool } from '../config/db.js';

// "Scaduto" non è salvato: è un Assegnato con la scadenza passata.
const STATO_CALCOLATO = `
  CASE WHEN a.stato = 'Assegnato' AND a.data_scadenza < current_date THEN 'Scaduto' ELSE a.stato END`;

const SELEZIONE_ASSEGNAZIONI = `
  SELECT a.assegnazione_id,
         a.corso_id, c.titolo, c.descrizione, c.durata_ore, c.obbligatorio, c.attivo,
         c.categoria_id, cat.nome AS categoria,
         a.dipendente_id, u.nome, u.cognome, u.email,
         to_char(a.data_assegnazione, 'YYYY-MM-DD') AS data_assegnazione,
         to_char(a.data_scadenza, 'YYYY-MM-DD') AS data_scadenza,
         ${STATO_CALCOLATO} AS stato,
         to_char(a.data_completamento, 'YYYY-MM-DD') AS data_completamento
    FROM assegnazioni_corsi a
    JOIN corsi c ON c.corso_id = a.corso_id
    JOIN categorie cat ON cat.categoria_id = c.categoria_id
    JOIN utenti u ON u.utente_id = a.dipendente_id`;

export async function trova({ dipendenteId, categoriaId, corsoId, stato, scadenzaDa, scadenzaA }) {
  const { rows } = await pool.query(
    `${SELEZIONE_ASSEGNAZIONI}
     WHERE ($1::int IS NULL OR a.dipendente_id = $1)
       AND ($2::int IS NULL OR c.categoria_id = $2)
       AND ($3::int IS NULL OR a.corso_id = $3)
       AND ($4::text IS NULL OR ${STATO_CALCOLATO} = $4)
       AND ($5::date IS NULL OR a.data_scadenza >= $5)
       AND ($6::date IS NULL OR a.data_scadenza <= $6)
     ORDER BY a.data_assegnazione DESC, a.assegnazione_id DESC`,
    [dipendenteId, categoriaId, corsoId, stato, scadenzaDa, scadenzaA]
  );
  return rows;
}

export async function trovaPerId(id) {
  const { rows } = await pool.query(`${SELEZIONE_ASSEGNAZIONI} WHERE a.assegnazione_id = $1`, [id]);
  return rows[0];
}

// Aperta = Assegnato o Scaduto (stato salvato 'Assegnato'); escludiId serve in modifica.
export async function esisteAperta(corsoId, dipendenteId, escludiId = null) {
  const { rowCount } = await pool.query(
    `SELECT 1 FROM assegnazioni_corsi
      WHERE corso_id = $1 AND dipendente_id = $2 AND stato = 'Assegnato'
        AND ($3::int IS NULL OR assegnazione_id <> $3)`,
    [corsoId, dipendenteId, escludiId]
  );
  return rowCount > 0;
}

export async function inserisci({ corsoId, dipendenteId, dataAssegnazione, dataScadenza }) {
  const { rows } = await pool.query(
    `INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_assegnazione, data_scadenza)
     VALUES ($1, $2, $3, $4)
     RETURNING assegnazione_id`,
    [corsoId, dipendenteId, dataAssegnazione, dataScadenza]
  );
  return rows[0].assegnazione_id;
}

export async function aggiornaAperta(id, { corsoId, dipendenteId, dataAssegnazione, dataScadenza }) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazioni_corsi
        SET corso_id = $2, dipendente_id = $3, data_assegnazione = $4, data_scadenza = $5
      WHERE assegnazione_id = $1 AND stato = 'Assegnato'`,
    [id, corsoId, dipendenteId, dataAssegnazione, dataScadenza]
  );
  return rowCount > 0;
}

export async function completaAperta(id, dipendenteId) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazioni_corsi
        SET stato = 'Completato', data_completamento = current_date
      WHERE assegnazione_id = $1 AND dipendente_id = $2 AND stato = 'Assegnato'`,
    [id, dipendenteId]
  );
  return rowCount > 0;
}

export async function annullaAperta(id) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazioni_corsi SET stato = 'Annullato'
      WHERE assegnazione_id = $1 AND stato = 'Assegnato'`,
    [id]
  );
  return rowCount > 0;
}

export async function elimina(id) {
  const { rowCount } = await pool.query('DELETE FROM assegnazioni_corsi WHERE assegnazione_id = $1', [id]);
  return rowCount > 0;
}
