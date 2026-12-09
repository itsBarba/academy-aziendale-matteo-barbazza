import { ListChecks, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { chiamaApi } from "@/api";
import MessaggioErrore from "@/components/MessaggioErrore";
import TitoloPagina from "@/components/TitoloPagina";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function Dipendenti() {
  const [dipendenti, setDipendenti] = useState([]);
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [cerca, setCerca] = useState("");
  const [inCaricamento, setInCaricamento] = useState(true);
  const [errore, setErrore] = useState("");

  useEffect(() => {
    Promise.all([chiamaApi("/utenti/dipendenti"), chiamaApi("/assegnazioni-corsi")])
      .then(([tuttiDipendenti, tutteAssegnazioni]) => {
        setDipendenti(tuttiDipendenti);
        setAssegnazioni(tutteAssegnazioni);
      })
      .catch((err) => setErrore(err.message))
      .finally(() => setInCaricamento(false));
  }, []);

  const conta = (dipendente, stato) =>
    assegnazioni.filter((a) => a.dipendente.id === dipendente.id && a.stato === stato).length;

  const testo = cerca.trim().toLowerCase();
  const visibili = dipendenti.filter((d) => `${d.nome} ${d.cognome} ${d.email}`.toLowerCase().includes(testo));

  return (
    <>
      <TitoloPagina titolo="Dipendenti" descrizione="I dipendenti dell'azienda e l'andamento dei loro corsi." />

      {errore && <MessaggioErrore className="mb-4">{errore}</MessaggioErrore>}

      <Card>
        <CardContent>
          <div className="relative mb-4 max-w-sm">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Cerca dipendente"
              placeholder="Cerca per nome o email"
              className="pl-8"
              value={cerca}
              onChange={(evento) => setCerca(evento.target.value)}
            />
          </div>

          {inCaricamento ? (
            <p className="text-muted-foreground">Caricamento...</p>
          ) : visibili.length === 0 ? (
            <p className="text-muted-foreground">
              {testo === "" ? "Non ci sono dipendenti." : "Nessun dipendente corrisponde alla ricerca."}
            </p>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted-foreground">
                {visibili.length === 1 ? "1 dipendente" : `${visibili.length} dipendenti`}
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Dipendente</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-right">Da completare</TableHead>
                    <TableHead className="text-right">Scaduti</TableHead>
                    <TableHead className="text-right">Completati</TableHead>
                    <TableHead className="text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibili.map((d) => {
                    const scaduti = conta(d, "Scaduto");
                    return (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">
                          {d.cognome} {d.nome}
                        </TableCell>
                        <TableCell>{d.email}</TableCell>
                        <TableCell className="text-right">{conta(d, "Assegnato")}</TableCell>
                        <TableCell className={scaduti > 0 ? "text-right font-medium text-destructive" : "text-right"}>
                          {scaduti}
                        </TableCell>
                        <TableCell className="text-right">{conta(d, "Completato")}</TableCell>
                        <TableCell>
                          <div className="flex justify-end">
                            <Button asChild variant="outline" size="sm">
                              <Link to={`/assegnazioni?dipendenteId=${d.id}`}>
                                <ListChecks />
                                Assegnazioni
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default Dipendenti;
