import { pool } from '../config/db.js';

// Mese = mese di assegnazione; le annullate non contano. ::float8 perché pg restituisce i numeric come stringhe.
export async function academy({ da, a, categoriaId, dipendenteId }) {
  const { rows } = await pool.query(
    `SELECT to_char(asg.data_assegnazione, 'YYYY-MM') AS mese,
            cat.nome AS categoria,
            count(*)::int AS numero_assegnazioni,
            count(*) FILTER (WHERE asg.stato = 'Completato')::int AS numero_completamenti,
            round(100.0 * count(*) FILTER (WHERE asg.stato = 'Completato') / count(*), 2)::float8 AS percentuale
       FROM assegnazioni_corsi asg
       JOIN corsi c ON c.corso_id = asg.corso_id
       JOIN categorie cat ON cat.categoria_id = c.categoria_id
      WHERE asg.stato <> 'Annullato'
        AND ($1::text IS NULL OR to_char(asg.data_assegnazione, 'YYYY-MM') >= $1)
        AND ($2::text IS NULL OR to_char(asg.data_assegnazione, 'YYYY-MM') <= $2)
        AND ($3::int IS NULL OR c.categoria_id = $3)
        AND ($4::int IS NULL OR asg.dipendente_id = $4)
      GROUP BY mese, cat.nome
      ORDER BY mese, cat.nome`,
    [da, a, categoriaId, dipendenteId]
  );
  return rows;
}
