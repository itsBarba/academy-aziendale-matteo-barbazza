import { useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import Layout from "./components/Layout.jsx";
import SoloRuolo from "./components/SoloRuolo.jsx";
import Assegnazioni from "./pages/Assegnazioni.jsx";
import CatalogoCorsi from "./pages/CatalogoCorsi.jsx";
import DashboardDipendente from "./pages/DashboardDipendente.jsx";
import DashboardReferente from "./pages/DashboardReferente.jsx";
import Dipendenti from "./pages/Dipendenti.jsx";
import Login from "./pages/Login.jsx";
import MieiCorsi from "./pages/MieiCorsi.jsx";
import Registrazione from "./pages/Registrazione.jsx";
import Statistiche from "./pages/Statistiche.jsx";

// Utente salvato dopo l'ultimo login (null se nessuno è entrato).
function leggiUtenteSalvato() {
  const salvato = localStorage.getItem("utente");
  return salvato ? JSON.parse(salvato) : null;
}

function App() {
  const [utente, setUtente] = useState(leggiUtenteSalvato);

  function gestisciLogin(dati) {
    localStorage.setItem("token", dati.token);
    localStorage.setItem("utente", JSON.stringify(dati.utente));
    setUtente(dati.utente);
  }

  function esci() {
    localStorage.removeItem("token");
    localStorage.removeItem("utente");
    setUtente(null);
  }

  function soloPer(ruolo, pagina) {
    return (
      <SoloRuolo utente={utente} ruolo={ruolo}>
        {pagina}
      </SoloRuolo>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={utente ? <Navigate to="/" replace /> : <Login onLogin={gestisciLogin} />}
      />
      <Route
        path="/registrazione"
        element={utente ? <Navigate to="/" replace /> : <Registrazione onLogin={gestisciLogin} />}
      />

      {/* pagine riservate: Layout rimanda al login chi non è entrato */}
      <Route element={<Layout utente={utente} onEsci={esci} />}>
        <Route
          path="/"
          element={
            utente?.ruolo === "Referente" ? (
              <DashboardReferente utente={utente} />
            ) : (
              <DashboardDipendente utente={utente} />
            )
          }
        />
        <Route path="/miei-corsi" element={soloPer("Dipendente", <MieiCorsi />)} />
        <Route path="/corsi" element={soloPer("Referente", <CatalogoCorsi />)} />
        <Route path="/assegnazioni" element={soloPer("Referente", <Assegnazioni />)} />
        <Route path="/dipendenti" element={soloPer("Referente", <Dipendenti />)} />
        <Route path="/statistiche" element={soloPer("Referente", <Statistiche />)} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
