// Applica in ordine i file di migrations/ non ancora eseguiti; si può rilanciare senza danni.
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL non è impostata.');
  process.exit(1);
}

const cartella = new URL('../migrations/', import.meta.url);
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  await client.connect();
  await client.query(`
    CREATE TABLE IF NOT EXISTS migrazioni (
      nome_file       VARCHAR(255) PRIMARY KEY,
      data_esecuzione TIMESTAMPTZ  NOT NULL DEFAULT now()
    )`);

  const { rows } = await client.query('SELECT nome_file FROM migrazioni');
  const eseguite = new Set(rows.map((riga) => riga.nome_file));
  const daEseguire = (await readdir(cartella))
    .filter((nome) => nome.endsWith('.sql') && !eseguite.has(nome))
    .sort();

  for (const nome of daEseguire) {
    const sql = await readFile(new URL(nome, cartella), 'utf8');
    // file e registrazione nella stessa transazione: o tutto o niente
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO migrazioni (nome_file) VALUES ($1)', [nome]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw new Error(`${nome}: ${err.message}`);
    }
    console.log(`Migrazione applicata: ${nome}`);
  }

  if (daEseguire.length === 0) console.log('Nessuna migrazione da applicare.');
} catch (err) {
  console.error('Migrazioni non riuscite:', err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
