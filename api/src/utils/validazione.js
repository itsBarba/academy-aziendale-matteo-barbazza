import { ErroreHttp } from './ErroreHttp.js';

const MASSIMO_INTEGER = 2147483647;

export function isIdValido(valore) {
  return Number.isInteger(valore) && valore >= 1 && valore <= MASSIMO_INTEGER;
}

export function leggiId(valore) {
  const id = /^\d+$/.test(valore) ? Number(valore) : NaN;
  if (!isIdValido(id)) {
    throw new ErroreHttp(400, 'Id non valido');
  }
  return id;
}

// Filtri in query string: assente o vuoto = nessun filtro.
export function isAssente(valore) {
  return valore === undefined || valore === '';
}

export function leggiIdFiltro(valore, nome) {
  if (isAssente(valore)) {
    return null;
  }
  const id = typeof valore === 'string' && /^\d+$/.test(valore) ? Number(valore) : NaN;
  if (!isIdValido(id)) {
    throw new ErroreHttp(400, `${nome} deve essere un intero positivo`);
  }
  return id;
}

export function isMeseValido(valore) {
  return typeof valore === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(valore);
}

export function isDataValida(valore) {
  if (typeof valore !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valore)) {
    return false;
  }
  const data = new Date(`${valore}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valore;
}
