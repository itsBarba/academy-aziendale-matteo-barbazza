export const STATI = ["Assegnato", "Scaduto", "Completato", "Annullato"];

// Solo le aperte si possono completare, modificare o annullare.
export function isAperta(assegnazione) {
  return assegnazione.stato === "Assegnato" || assegnazione.stato === "Scaduto";
}

export function isInRitardo(assegnazione) {
  return assegnazione.dataCompletamento > assegnazione.dataScadenza;
}

// Colori degli stati di un'assegnazione (badge e schede della dashboard).
export const COLORI_STATO = {
  Assegnato: "bg-accent text-accent-foreground",
  Completato: "bg-primary/10 text-primary",
  Scaduto: "bg-destructive/10 text-destructive",
  Annullato: "bg-muted text-muted-foreground",
};
