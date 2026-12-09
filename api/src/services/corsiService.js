import * as corsiRepository from '../repositories/corsiRepository.js';
import * as categorieRepository from '../repositories/categorieRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { isAssente, isIdValido, leggiIdFiltro } from '../utils/validazione.js';

const LUNGHEZZA_MASSIMA_TITOLO = 150;
const LUNGHEZZA_MASSIMA_DESCRIZIONE = 2000;
const DURATA_MASSIMA_ORE = 1000;

function mappaCorso(corso) {
  return {
    id: corso.corso_id,
    titolo: corso.titolo,
    descrizione: corso.descrizione,
    categoria: { id: corso.categoria_id, nome: corso.categoria },
    durataOre: corso.durata_ore,
    obbligatorio: corso.obbligatorio,
    attivo: corso.attivo,
    numeroAssegnazioni: corso.numero_assegnazioni,
  };
}

async function trovaEsistente(id) {
  const corso = await corsiRepository.trovaPerId(id);
  if (!corso) {
    throw new ErroreHttp(404, 'Corso non trovato');
  }
  return corso;
}

async function trovaMappato(id) {
  return mappaCorso(await trovaEsistente(id));
}

function leggiFiltri({ categoriaId, attivo }) {
  if (!isAssente(attivo) && attivo !== 'true' && attivo !== 'false') {
    throw new ErroreHttp(400, 'attivo deve essere true o false');
  }
  return {
    categoriaId: leggiIdFiltro(categoriaId, 'categoriaId'),
    attivo: isAssente(attivo) ? null : attivo === 'true',
  };
}

async function validaDati({ titolo, descrizione, categoriaId, durataOre, obbligatorio }) {
  if (typeof titolo !== 'string' || titolo.trim() === '') {
    throw new ErroreHttp(400, 'Il titolo è obbligatorio');
  }
  if (titolo.trim().length > LUNGHEZZA_MASSIMA_TITOLO) {
    throw new ErroreHttp(400, `Il titolo può avere al massimo ${LUNGHEZZA_MASSIMA_TITOLO} caratteri`);
  }
  if (descrizione !== undefined && descrizione !== null && typeof descrizione !== 'string') {
    throw new ErroreHttp(400, 'La descrizione deve essere un testo');
  }
  if (typeof descrizione === 'string' && descrizione.trim().length > LUNGHEZZA_MASSIMA_DESCRIZIONE) {
    throw new ErroreHttp(400, `La descrizione può avere al massimo ${LUNGHEZZA_MASSIMA_DESCRIZIONE} caratteri`);
  }
  if (!isIdValido(categoriaId)) {
    throw new ErroreHttp(400, 'La categoria è obbligatoria');
  }
  if (!Number.isInteger(durataOre) || durataOre <= 0 || durataOre > DURATA_MASSIMA_ORE) {
    throw new ErroreHttp(400, `La durata deve essere un numero intero di ore tra 1 e ${DURATA_MASSIMA_ORE}`);
  }
  if (obbligatorio !== undefined && typeof obbligatorio !== 'boolean') {
    throw new ErroreHttp(400, 'obbligatorio deve essere true o false');
  }
  if (!(await categorieRepository.esiste(categoriaId))) {
    throw new ErroreHttp(400, 'Categoria non esistente');
  }

  return {
    titolo: titolo.trim(),
    // descrizione vuota salvata come NULL
    descrizione: descrizione?.trim() || null,
    categoriaId,
    durataOre,
    obbligatorio: obbligatorio ?? false,
  };
}

export async function elenco(query) {
  const corsi = await corsiRepository.trova(leggiFiltri(query));
  return corsi.map(mappaCorso);
}

export function dettaglio(id) {
  return trovaMappato(id);
}

export async function crea(dati) {
  const id = await corsiRepository.inserisci(await validaDati(dati));
  return trovaMappato(id);
}

export async function modifica(id, dati) {
  await trovaEsistente(id);
  const valori = await validaDati(dati);
  if (!(await corsiRepository.aggiorna(id, valori))) {
    throw new ErroreHttp(404, 'Corso non trovato');
  }
  return trovaMappato(id);
}

async function impostaAttivo(id, attivo) {
  if (!(await corsiRepository.impostaAttivo(id, attivo))) {
    throw new ErroreHttp(404, 'Corso non trovato');
  }
  return trovaMappato(id);
}

export function attiva(id) {
  return impostaAttivo(id, true);
}

export function disattiva(id) {
  return impostaAttivo(id, false);
}

export async function elimina(id) {
  let eliminato;
  try {
    eliminato = await corsiRepository.elimina(id);
  } catch (err) {
    // 23503: violazione di chiave esterna, il corso ha assegnazioni (ON DELETE RESTRICT)
    if (err.code === '23503') {
      throw new ErroreHttp(409, 'Il corso ha assegnazioni collegate e non può essere eliminato: puoi disattivarlo');
    }
    throw err;
  }
  if (!eliminato) {
    throw new ErroreHttp(404, 'Corso non trovato');
  }
}
