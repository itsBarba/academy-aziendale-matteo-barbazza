// Date dell'API "AAAA-MM-GG": si riordinano i pezzi, senza new Date() (eviterebbe il giorno prima in alcuni fusi).
export function formattaData(testo) {
  if (!testo) {
    return "";
  }
  const [anno, mese, giorno] = testo.split("-");
  return `${giorno}/${mese}/${anno}`;
}

// 66.666 diventa "66,67%".
export function formattaPercentuale(numero) {
  return `${numero.toLocaleString("it-IT", { maximumFractionDigits: 2 })}%`;
}

// La data di oggi come "AAAA-MM-GG", nel fuso del browser (toISOString userebbe UTC).
export function oggi() {
  const adesso = new Date();
  const mese = String(adesso.getMonth() + 1).padStart(2, "0");
  const giorno = String(adesso.getDate()).padStart(2, "0");
  return `${adesso.getFullYear()}-${mese}-${giorno}`;
}

const NOMI_MESI = [
  "gennaio",
  "febbraio",
  "marzo",
  "aprile",
  "maggio",
  "giugno",
  "luglio",
  "agosto",
  "settembre",
  "ottobre",
  "novembre",
  "dicembre",
];

// Mesi dell'API "AAAA-MM": "2026-10" diventa "ottobre 2026".
export function formattaMese(testo) {
  const [anno, mese] = testo.split("-");
  return `${NOMI_MESI[Number(mese) - 1]} ${anno}`;
}
