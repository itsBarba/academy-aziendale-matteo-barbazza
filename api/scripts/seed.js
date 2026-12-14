// Carica i dati di prova di db/seed.sql. Se ci sono già utenti non fa niente, a meno di --forza
// (che cancella tutto: seed.sql fa TRUNCATE). Uso: npm run db:seed [-- --forza]
import { readFile } from 'node:fs/promises';
import pg from 'pg';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL non è impostata.');
  process.exit(1);
}

const forza = process.argv.includes('--forza');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  const sql = await readFile(new URL('../../db/seed.sql', import.meta.url), 'utf8');
  await client.connect();

  const { rows } = await client.query('SELECT count(*)::int AS numero FROM utenti');
  if (rows[0].numero > 0 && !forza) {
    console.log('Il database ha già degli utenti: seed saltato. Con --forza cancella tutto e ricarica i dati di prova.');
  } else {
    await client.query(sql);
    console.log('Dati di prova caricati.');
  }
} catch (err) {
  // 42P01: tabella inesistente
  const messaggio = err.code === '42P01' ? 'tabelle mancanti, lancia prima npm run db:migrate' : err.message;
  console.error('Seed non riuscito:', messaggio);
  process.exitCode = 1;
} finally {
  await client.end();
}
