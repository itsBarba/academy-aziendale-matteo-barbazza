import { CircleCheck, Clock, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { chiamaApi } from "@/api";
import BadgeStato from "@/components/BadgeStato";
import MessaggioErrore from "@/components/MessaggioErrore";
import SchedaNumero from "@/components/SchedaNumero";
import TitoloPagina from "@/components/TitoloPagina";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formattaData } from "@/formato";
import { COLORI_STATO } from "@/stati";

function DashboardDipendente({ utente }) {
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [errore, setErrore] = useState("");
  const [inCaricamento, setInCaricamento] = useState(true);

  useEffect(() => {
    chiamaApi("/assegnazioni-corsi")
      .then(setAssegnazioni)
      .catch((err) => setErrore(err.message))
      .finally(() => setInCaricamento(false));
  }, []);

  const conta = (stato) => assegnazioni.filter((a) => a.stato === stato).length;

  // da completare (Assegnati e Scaduti), dalla scadenza più vicina
  const prossime = assegnazioni
    .filter((a) => a.stato === "Assegnato" || a.stato === "Scaduto")
    .sort((a, b) => a.dataScadenza.localeCompare(b.dataScadenza))
    .slice(0, 5);

  return (
    <>
      <TitoloPagina titolo={`Ciao, ${utente.nome}`} descrizione="Ecco la situazione dei tuoi corsi." />

      {errore && <MessaggioErrore>{errore}</MessaggioErrore>}
      {inCaricamento && <p className="text-muted-foreground">Caricamento...</p>}

      {!inCaricamento && !errore && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <SchedaNumero
              etichetta="Da completare"
              valore={conta("Assegnato")}
              icona={Clock}
              colore={COLORI_STATO.Assegnato}
              a="/miei-corsi?stato=Assegnato"
            />
            <SchedaNumero
              etichetta="Scaduti"
              valore={conta("Scaduto")}
              icona={TriangleAlert}
              colore={COLORI_STATO.Scaduto}
              a="/miei-corsi?stato=Scaduto"
            />
            <SchedaNumero
              etichetta="Completati"
              valore={conta("Completato")}
              icona={CircleCheck}
              colore={COLORI_STATO.Completato}
              a="/miei-corsi?stato=Completato"
            />
          </div>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Prossime scadenze</CardTitle>
              <CardDescription>I corsi ancora da completare, dalla scadenza più vicina.</CardDescription>
            </CardHeader>
            <CardContent>
              {prossime.length === 0 ? (
                <p className="text-sm text-muted-foreground">Non hai corsi da completare.</p>
              ) : (
                <ul className="divide-y">
                  {prossime.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="font-medium">{a.corso.titolo}</p>
                        <p className="text-sm text-muted-foreground">
                          {a.categoria.nome} · {a.corso.durataOre} ore
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-muted-foreground">Scadenza {formattaData(a.dataScadenza)}</span>
                        <BadgeStato stato={a.stato} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <Button asChild variant="outline" className="mt-4">
                <Link to="/miei-corsi">Vedi tutti i miei corsi</Link>
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}

export default DashboardDipendente;
