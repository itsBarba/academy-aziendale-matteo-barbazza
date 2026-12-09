// Unico punto da cui le pagine riservate parlano con l'API (il prefisso /api lo aggiunge lei).
export async function chiamaApi(percorso, { method = "GET", body } = {}) {
  const intestazioni = {};

  const token = localStorage.getItem("token");
  if (token) {
    intestazioni.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    intestazioni["Content-Type"] = "application/json";
  }

  const risposta = await fetch(`/api${percorso}`, {
    method,
    headers: intestazioni,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // token mancante, scaduto o non valido: la sessione è finita
  if (risposta.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("utente");
    window.location.href = "/login";
    throw new Error("Sessione scaduta: accedi di nuovo");
  }

  if (risposta.status === 204) {
    return null;
  }

  // se l'API è spenta Vite risponde con un errore che non è JSON
  const dati = await risposta.json().catch(() => null);

  if (!risposta.ok) {
    throw new Error(dati?.errore ?? "Impossibile contattare il server");
  }
  return dati;
}
