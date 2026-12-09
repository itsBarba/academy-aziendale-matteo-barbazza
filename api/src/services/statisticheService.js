import * as statisticheRepository from '../repositories/statisticheRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { isAssente, isMeseValido, leggiIdFiltro } from '../utils/validazione.js';

function leggiMese(valore, nome) {
  if (isAssente(valore)) {
    return null;
  }
  if (!isMeseValido(valore)) {
    throw new ErroreHttp(400, `${nome} deve essere nel formato AAAA-MM`);
  }
  return valore;
}

// Un solo mese (mese) oppure un periodo di mesi (da, a, anche solo uno dei due).
function leggiFiltri({ mese, da, a, categoriaId, dipendenteId }) {
  const meseScelto = leggiMese(mese, 'mese');
  const filtri = {
    da: leggiMese(da, 'da'),
    a: leggiMese(a, 'a'),
    categoriaId: leggiIdFiltro(categoriaId, 'categoriaId'),
    dipendenteId: leggiIdFiltro(dipendenteId, 'dipendenteId'),
  };

  if (meseScelto && (filtri.da || filtri.a)) {
    throw new ErroreHttp(400, 'Usa mese oppure il periodo da/a, non entrambi');
  }
  if (meseScelto) {
    filtri.da = meseScelto;
    filtri.a = meseScelto;
  }
  if (filtri.da && filtri.a && filtri.a < filtri.da) {
    throw new ErroreHttp(400, 'Il mese finale non può precedere quello iniziale');
  }
  return filtri;
}

export async function academy(query) {
  const righe = await statisticheRepository.academy(leggiFiltri(query));
  return righe.map((riga) => ({
    mese: riga.mese,
    categoria: riga.categoria,
    numeroAssegnazioni: riga.numero_assegnazioni,
    numeroCompletamenti: riga.numero_completamenti,
    percentualeCompletamento: riga.percentuale,
  }));
}
