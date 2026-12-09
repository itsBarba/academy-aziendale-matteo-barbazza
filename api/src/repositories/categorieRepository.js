import { pool } from '../config/db.js';

export async function trovaTutte() {
  const { rows } = await pool.query('SELECT categoria_id, nome FROM categorie ORDER BY nome');
  return rows;
}

export async function esiste(id) {
  const { rowCount } = await pool.query('SELECT 1 FROM categorie WHERE categoria_id = $1', [id]);
  return rowCount > 0;
}
