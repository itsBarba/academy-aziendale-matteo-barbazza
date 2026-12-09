import * as assegnazioniService from '../services/assegnazioniService.js';
import { leggiId } from '../utils/validazione.js';

export async function elenco(req, res) {
  res.json(await assegnazioniService.elenco(req.query, req.utente));
}

export async function dettaglio(req, res) {
  res.json(await assegnazioniService.dettaglio(leggiId(req.params.id), req.utente));
}

export async function crea(req, res) {
  res.status(201).json(await assegnazioniService.crea(req.body ?? {}));
}

export async function modifica(req, res) {
  res.json(await assegnazioniService.modifica(leggiId(req.params.id), req.body ?? {}));
}

export async function completa(req, res) {
  res.json(await assegnazioniService.completa(leggiId(req.params.id), req.utente));
}

export async function annulla(req, res) {
  res.json(await assegnazioniService.annulla(leggiId(req.params.id)));
}

export async function elimina(req, res) {
  await assegnazioniService.elimina(leggiId(req.params.id));
  res.status(204).end();
}
