import * as assegnazioniRepository from '../repositories/assegnazioniRepository.js';
import * as corsiRepository from '../repositories/corsiRepository.js';
import * as utentiRepository from '../repositories/utentiRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { isAssente, isDataValida, isIdValido, leggiIdFiltro } from '../utils/validazione.js';

const STATI = ['Assegnato', 'Completato', 'Scaduto', 'Annullato'];

function mappaAssegnazione(a) {
  return {
    id: a.assegnazione_id,
    corso: {
      id: a.corso_id,
      titolo: a.titolo,
      descrizione: a.descrizione,
      durataOre: a.durata_ore,
      obbligatorio: a.obbligatorio,
      attivo: a.attivo,
    },
    categoria: { id: a.categoria_id, nome: a.categoria },
    dipendente: { id: a.dipendente_id, nome: a.nome, cognome: a.cognome, email: a.email },
    dataAssegnazione: a.data_assegnazione,
    dataScadenza: a.data_scadenza,
    stato: a.stato,
    dataCompletamento: a.data_completamento,
  };
}

function isReferente(utente) {
  return utente.ruolo === 'Referente';
}

// Solo le aperte si possono modificare, completare o annullare.
function isAperta(assegnazione) {
  return assegnazione.stato === 'Assegnato' || assegnazione.stato === 'Scaduto';
}

async function trovaEsistente(id) {
  const assegnazione = await assegnazioniRepository.trovaPerId(id);
  if (!assegnazione) {
    throw new ErroreHttp(404, 'Assegnazione non trovata');
  }
  return assegnazione;
}

// Per un dipendente quelle degli altri "non esistono" (404, non 403).
async function trovaVisibile(id, utente) {
  const assegnazione = await trovaEsistente(id);
  if (!isReferente(utente) && assegnazione.dipendente_id !== utente.id) {
    throw new ErroreHttp(404, 'Assegnazione non trovata');
  }
  return assegnazione;
}

async function trovaMappata(id) {
  return mappaAssegnazione(await trovaEsistente(id));
}

function leggiData(valore, nome) {
  if (isAssente(valore)) {
    return null;
  }
  if (!isDataValida(valore)) {
    throw new ErroreHttp(400, `${nome} deve essere una data nel formato AAAA-MM-GG`);
  }
  return valore;
}

function leggiFiltri(query, utente) {
  const { stato, categoriaId, corsoId, dipendenteId, scadenzaDa, scadenzaA } = query;

  if (!isAssente(stato) && !STATI.includes(stato)) {
    throw new ErroreHttp(400, `stato deve essere uno tra: ${STATI.join(', ')}`);
  }
  const filtri = {
    stato: isAssente(stato) ? null : stato,
    categoriaId: leggiIdFiltro(categoriaId, 'categoriaId'),
    corsoId: leggiIdFiltro(corsoId, 'corsoId'),
    // il dipendente vede sempre e solo le proprie, qualunque dipendenteId mandi
    dipendenteId: isReferente(utente) ? leggiIdFiltro(dipendenteId, 'dipendenteId') : utente.id,
    scadenzaDa: leggiData(scadenzaDa, 'scadenzaDa'),
    scadenzaA: leggiData(scadenzaA, 'scadenzaA'),
  };
  if (filtri.scadenzaDa && filtri.scadenzaA && filtri.scadenzaA < filtri.scadenzaDa) {
    throw new ErroreHttp(400, 'scadenzaA non può precedere scadenzaDa');
  }
  return filtri;
}

async function validaDati({ corsoId, dipendenteId, dataAssegnazione, dataScadenza }) {
  if (!isIdValido(corsoId)) {
    throw new ErroreHttp(400, 'Il corso è obbligatorio');
  }
  if (!isIdValido(dipendenteId)) {
    throw new ErroreHttp(400, 'Il dipendente è obbligatorio');
  }
  if (!isDataValida(dataAssegnazione) || !isDataValida(dataScadenza)) {
    throw new ErroreHttp(400, 'Data di assegnazione e data di scadenza sono obbligatorie nel formato AAAA-MM-GG');
  }
  if (dataScadenza < dataAssegnazione) {
    throw new ErroreHttp(400, 'La data di scadenza non può precedere la data di assegnazione');
  }

  const dipendente = await utentiRepository.trovaPerId(dipendenteId);
  if (!dipendente || dipendente.ruolo !== 'Dipendente') {
    throw new ErroreHttp(400, 'Dipendente non esistente');
  }
  const corso = await corsiRepository.trovaPerId(corsoId);
  if (!corso) {
    throw new ErroreHttp(400, 'Corso non esistente');
  }

  return { valori: { corsoId, dipendenteId, dataAssegnazione, dataScadenza }, corso };
}

export async function elenco(query, utente) {
  const assegnazioni = await assegnazioniRepository.trova(leggiFiltri(query, utente));
  return assegnazioni.map(mappaAssegnazione);
}

export async function dettaglio(id, utente) {
  return mappaAssegnazione(await trovaVisibile(id, utente));
}

export async function crea(dati) {
  const { valori, corso } = await validaDati(dati);
  if (!corso.attivo) {
    throw new ErroreHttp(409, 'Il corso non è attivo e non può essere assegnato');
  }
  if (await assegnazioniRepository.esisteAperta(valori.corsoId, valori.dipendenteId)) {
    throw new ErroreHttp(409, 'Il dipendente ha già un\'assegnazione aperta per questo corso');
  }
  const id = await assegnazioniRepository.inserisci(valori);
  return trovaMappata(id);
}

export async function modifica(id, dati) {
  const assegnazione = await trovaEsistente(id);
  if (!isAperta(assegnazione)) {
    throw new ErroreHttp(409, `L'assegnazione è in stato ${assegnazione.stato} e non può essere modificata`);
  }

  const { valori, corso } = await validaDati(dati);
  // si può tenere il corso attuale anche se nel frattempo è stato disattivato, non passare a uno non attivo
  if (!corso.attivo && valori.corsoId !== assegnazione.corso_id) {
    throw new ErroreHttp(409, 'Il corso non è attivo e non può essere assegnato');
  }
  if (await assegnazioniRepository.esisteAperta(valori.corsoId, valori.dipendenteId, id)) {
    throw new ErroreHttp(409, 'Il dipendente ha già un\'assegnazione aperta per questo corso');
  }
  if (!(await assegnazioniRepository.aggiornaAperta(id, valori))) {
    throw new ErroreHttp(409, 'L\'assegnazione non è più aperta e non può essere modificata');
  }
  return trovaMappata(id);
}

export async function completa(id, utente) {
  const assegnazione = await trovaVisibile(id, utente);
  if (!isAperta(assegnazione)) {
    throw new ErroreHttp(409, `L'assegnazione è in stato ${assegnazione.stato} e non può essere completata`);
  }

  let completata;
  try {
    completata = await assegnazioniRepository.completaAperta(id, utente.id);
  } catch (err) {
    // 23514: CHECK del DB, il completamento (oggi) precede la data di assegnazione
    if (err.code === '23514') {
      throw new ErroreHttp(409, 'Non puoi completare un corso prima della sua data di assegnazione');
    }
    throw err;
  }
  if (!completata) {
    throw new ErroreHttp(409, 'L\'assegnazione non è più aperta e non può essere completata');
  }
  return trovaMappata(id);
}

export async function annulla(id) {
  const assegnazione = await trovaEsistente(id);
  if (!isAperta(assegnazione) || !(await assegnazioniRepository.annullaAperta(id))) {
    throw new ErroreHttp(409, `L'assegnazione è in stato ${assegnazione.stato} e non può essere annullata`);
  }
  return trovaMappata(id);
}

export async function elimina(id) {
  if (!(await assegnazioniRepository.elimina(id))) {
    throw new ErroreHttp(404, 'Assegnazione non trovata');
  }
}
