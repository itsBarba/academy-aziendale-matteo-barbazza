import { Navigate } from "react-router";

// Mostra children solo all'utente col ruolo richiesto, gli altri tornano alla dashboard.
function SoloRuolo({ utente, ruolo, children }) {
  if (utente.ruolo !== ruolo) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default SoloRuolo;
