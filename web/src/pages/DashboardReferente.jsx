import { BookOpen, CircleCheck, Clock, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { chiamaApi } from "@/api";
import MessaggioErrore from "@/components/MessaggioErrore";
import SchedaNumero from "@/components/SchedaNumero";
import TitoloPagina from "@/components/TitoloPagina";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formattaData } from "@/formato";
import { COLORI_STATO } from "@/stati";

function DashboardReferente({ utente }) {
  const [numeroCorsiAttivi, setNumeroCorsiAttivi] = useState(0);
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [errore, setErrore] = useState("");
  const [inCaricamento, setInCaricamento] = useState(true);

  useEffect(() => {
    Promise.all([chiamaApi("/corsi?attivo=true"), chiamaApi("/assegnazioni-corsi")])
      .then(([corsi, tutte]) => {
        setNumeroCorsiAttivi(corsi.length);
        setAssegnazioni(tutte);
      })
      .catch((err) => setErrore(err.message))
      .finally(() => setInCaricamento(false));
  }, []);

  const conta = (stato) => assegnazioni.filter((a) => a.stato === stato).length;

  // le scadute da più tempo in alto
  const scadute = assegnazioni
    .filter((a) => a.stato === "Scaduto")
    .sort((a, b) => a.dataScadenza.localeCompare(b.dataScadenza))
    .slice(0, 5);

  return (
    <>
      <TitoloPagina titolo={`Ciao, ${utente.nome}`} descrizione="Riepilogo della formazione in Academy." />

      {errore && <MessaggioErrore>{errore}</MessaggioErrore>}
      {inCaricamento && <p className="text-muted-foreground">Caricamento...</p>}

      {!inCaricamento && !errore && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SchedaNumero
              etichetta="Corsi attivi"
              valore={numeroCorsiAttivi}
              icona={BookOpen}
              colore="bg-secondary/30 text-secondary-foreground"
              a="/corsi"
            />
            <SchedaNumero
              etichetta="Da completare"
              valore={conta("Assegnato")}
              icona={Clock}
              colore={COLORI_STATO.Assegnato}
              a="/assegnazioni?stato=Assegnato"
            />
            <SchedaNumero
              etichetta="Scadute"
              valore={conta("Scaduto")}
              icona={TriangleAlert}
              colore={COLORI_STATO.Scaduto}
              a="/assegnazioni?stato=Scaduto"
            />
            <SchedaNumero
              etichetta="Completate"
              valore={conta("Completato")}
              icona={CircleCheck}
              colore={COLORI_STATO.Completato}
              a="/assegnazioni?stato=Completato"
            />
          </div>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Assegnazioni scadute</CardTitle>
              <CardDescription>Corsi non completati entro la scadenza, dai più vecchi.</CardDescription>
            </CardHeader>
            <CardContent>
              {scadute.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nessuna assegnazione scaduta.</p>
              ) : (
                <ul className="divide-y">
                  {scadute.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="font-medium">
                          {a.dipendente.nome} {a.dipendente.cognome}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {a.corso.titolo} · {a.categoria.nome}
                        </p>
                      </div>
                      <span className="text-sm text-destructive">Scaduta il {formattaData(a.dataScadenza)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Button asChild variant="outline" className="mt-4">
                <Link to="/assegnazioni?stato=Scaduto">Vedi tutte le scadute</Link>
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}

export default DashboardReferente;
