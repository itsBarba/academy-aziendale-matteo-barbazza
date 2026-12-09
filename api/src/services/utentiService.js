import * as utentiRepository from '../repositories/utentiRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { hashPassword, verificaPassword } from '../utils/password.js';
import { firmaToken } from '../utils/token.js';

function mappaUtente(utente) {
  return {
    id: utente.utente_id,
    nome: utente.nome,
    cognome: utente.cognome,
    email: utente.email,
    ruolo: utente.ruolo,
  };
}

function pulisciEmail(email) {
  return email.trim().toLowerCase();
}

export async function registra({ nome, cognome, email, password }) {
  if (
    typeof nome !== 'string' ||
    typeof cognome !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string'
  ) {
    throw new ErroreHttp(400, 'Nome, cognome, email e password sono obbligatori');
  }

  const nomePulito = nome.trim();
  const cognomePulito = cognome.trim();
  const emailPulita = pulisciEmail(email);

  if (nomePulito === '' || cognomePulito === '') {
    throw new ErroreHttp(400, 'Nome e cognome non possono essere vuoti');
  }
  if (nomePulito.length > 50 || cognomePulito.length > 50) {
    throw new ErroreHttp(400, 'Nome e cognome possono avere al massimo 50 caratteri');
  }
  if (!/^[^\s@]+@[^\s@]+$/.test(emailPulita)) {
    throw new ErroreHttp(400, 'Email non valida');
  }
  if (emailPulita.length > 100) {
    throw new ErroreHttp(400, 'Email troppo lunga (massimo 100 caratteri)');
  }
  // bcrypt usa solo i primi 72 byte
  if (password.length < 8 || password.length > 72) {
    throw new ErroreHttp(400, 'La password deve avere tra 8 e 72 caratteri');
  }

  const passwordHash = await hashPassword(password);

  try {
    // il ruolo non arriva mai dal client: il DB mette Dipendente
    const utente = await utentiRepository.inserisci({
      nome: nomePulito,
      cognome: cognomePulito,
      email: emailPulita,
      passwordHash,
    });
    return mappaUtente(utente);
  } catch (err) {
    if (err.code === '23505') {
      throw new ErroreHttp(409, 'Email già registrata');
    }
    throw err;
  }
}

export async function login({ email, password }) {
  if (typeof email !== 'string' || typeof password !== 'string' || email.trim() === '' || password === '') {
    throw new ErroreHttp(400, 'Email e password sono obbligatorie');
  }

  const utente = await utentiRepository.trovaPerEmailConHash(pulisciEmail(email));
  if (!utente || !(await verificaPassword(password, utente.password_hash))) {
    throw new ErroreHttp(401, 'Credenziali non valide');
  }

  return { token: firmaToken(utente), utente: mappaUtente(utente) };
}

export async function elencoDipendenti() {
  const dipendenti = await utentiRepository.trovaDipendenti();
  return dipendenti.map((utente) => ({
    id: utente.utente_id,
    nome: utente.nome,
    cognome: utente.cognome,
    email: utente.email,
  }));
}

export async function profilo(utenteId) {
  const utente = await utentiRepository.trovaPerId(utenteId);
  if (!utente) {
    throw new ErroreHttp(401, 'Token non valido');
  }
  return mappaUtente(utente);
}
