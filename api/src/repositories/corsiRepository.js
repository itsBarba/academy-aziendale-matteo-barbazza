import { pool } from '../config/db.js';

const SELEZIONE_CORSI = `
  SELECT c.corso_id, c.titolo, c.descrizione,
         c.categoria_id, cat.nome AS categoria,
         c.durata_ore, c.obbligatorio, c.attivo,
         (SELECT count(*)::int FROM assegnazioni_corsi a WHERE a.corso_id = c.corso_id) AS numero_assegnazioni
    FROM corsi c
    JOIN categorie cat ON cat.categoria_id = c.categoria_id`;

export async function trova({ categoriaId, attivo }) {
  const { rows } = await pool.query(
    `${SELEZIONE_CORSI}
     WHERE ($1::int IS NULL OR c.categoria_id = $1)
       AND ($2::boolean IS NULL OR c.attivo = $2)
     ORDER BY c.titolo`,
    [categoriaId, attivo]
  );
  return rows;
}

export async function trovaPerId(id) {
  const { rows } = await pool.query(`${SELEZIONE_CORSI} WHERE c.corso_id = $1`, [id]);
  return rows[0];
}

export async function inserisci({ titolo, descrizione, categoriaId, durataOre, obbligatorio }) {
  const { rows } = await pool.query(
    `INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING corso_id`,
    [titolo, descrizione, categoriaId, durataOre, obbligatorio]
  );
  return rows[0].corso_id;
}

export async function aggiorna(id, { titolo, descrizione, categoriaId, durataOre, obbligatorio }) {
  const { rowCount } = await pool.query(
    `UPDATE corsi
        SET titolo = $2, descrizione = $3, categoria_id = $4, durata_ore = $5, obbligatorio = $6
      WHERE corso_id = $1`,
    [id, titolo, descrizione, categoriaId, durataOre, obbligatorio]
  );
  return rowCount > 0;
}

export async function impostaAttivo(id, attivo) {
  const { rowCount } = await pool.query('UPDATE corsi SET attivo = $2 WHERE corso_id = $1', [id, attivo]);
  return rowCount > 0;
}

export async function elimina(id) {
  const { rowCount } = await pool.query('DELETE FROM corsi WHERE corso_id = $1', [id]);
  return rowCount > 0;
}
