import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { chiamaApi } from "@/api";
import Campo from "@/components/Campo";
import MessaggioErrore from "@/components/MessaggioErrore";
import TitoloPagina from "@/components/TitoloPagina";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formattaMese, formattaPercentuale } from "@/formato";

function leggiFiltri(parametri) {
  return {
    da: parametri.get("da") ?? "",
    a: parametri.get("a") ?? "",
    categoriaId: parametri.get("categoriaId") ?? "",
    dipendenteId: parametri.get("dipendenteId") ?? "",
  };
}

function percorsoApi(filtri) {
  const parametri = new URLSearchParams();
  for (const [chiave, valore] of Object.entries(filtri)) {
    if (valore) {
      parametri.set(chiave, valore);
    }
  }
  return `/statistiche/academy?${parametri}`;
}

// Percentuale con la barra sotto, usata sia nelle righe sia nel totale.
function Percentuale({ valore }) {
  return (
    <div className="flex items-center justify-end gap-3">
      <Progress value={valore} className="h-2 w-24" aria-label={formattaPercentuale(valore)} />
      <span className="w-16 text-right tabular-nums">{formattaPercentuale(valore)}</span>
    </div>
  );
}

function Statistiche() {
  const [parametri, setParametri] = useSearchParams();
  const filtri = leggiFiltri(parametri);
  const query = parametri.toString();
  const percorso = percorsoApi(filtri);

  const [categorie, setCategorie] = useState([]);
  const [dipendenti, setDipendenti] = useState([]);
  const [righe, setRighe] = useState([]);
  const [inCaricamento, setInCaricamento] = useState(true);
  const [errore, setErrore] = useState("");

  useEffect(() => {
    Promise.all([chiamaApi("/categorie"), chiamaApi("/utenti/dipendenti")])
      .then(([tutteCategorie, tuttiDipendenti]) => {
        setCategorie(tutteCategorie);
        setDipendenti(tuttiDipendenti);
      })
      .catch((err) => setErrore(err.message));
  }, []);

  useEffect(() => {
    let valida = true; // ignora le risposte arrivate dopo un altro cambio di filtri
    chiamaApi(percorso)
      .then((dati) => valida && setRighe(dati))
      .catch((err) => {
        if (valida) {
          // con filtri non validi non si lasciano a video i numeri di prima
          setRighe([]);
          setErrore(err.message);
        }
      })
      .finally(() => valida && setInCaricamento(false));
    return () => {
      valida = false;
    };
  }, [percorso]);

  function applicaFiltri(nuovi) {
    setParametri(nuovi, { replace: true });
    if (percorsoApi(leggiFiltri(nuovi)) !== percorso) {
      setInCaricamento(true);
    }
    setErrore("");
  }

  function cambiaFiltro(chiave, valore) {
    const nuovi = new URLSearchParams(parametri);
    if (valore) {
      nuovi.set(chiave, valore);
    } else {
      nuovi.delete(chiave);
    }
    applicaFiltri(nuovi);
  }

  const totaleAssegnazioni = righe.reduce((somma, riga) => somma + riga.numeroAssegnazioni, 0);
  const totaleCompletamenti = righe.reduce((somma, riga) => somma + riga.numeroCompletamenti, 0);
  const percentualeTotale = totaleAssegnazioni > 0 ? (totaleCompletamenti / totaleAssegnazioni) * 100 : 0;

  return (
    <>
      <TitoloPagina titolo="Statistiche" descrizione="Corsi assegnati e completati, per mese e categoria." />

      <Card className="mb-4">
        <CardContent className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Campo id="filtro-da" etichetta="Dal mese">
            <Input
              id="filtro-da"
              type="month"
              max={filtri.a || undefined}
              value={filtri.da}
              onChange={(evento) => cambiaFiltro("da", evento.target.value)}
            />
          </Campo>

          <Campo id="filtro-a" etichetta="Al mese">
            <Input
              id="filtro-a"
              type="month"
              min={filtri.da || undefined}
              value={filtri.a}
              onChange={(evento) => cambiaFiltro("a", evento.target.value)}
            />
          </Campo>

          <Campo id="filtro-categoria" etichetta="Categoria">
            <NativeSelect
              id="filtro-categoria"
              className="w-full"
              value={filtri.categoriaId}
              onChange={(evento) => cambiaFiltro("categoriaId", evento.target.value)}
            >
              <NativeSelectOption value="">Tutte</NativeSelectOption>
              {categorie.map((categoria) => (
                <NativeSelectOption key={categoria.id} value={categoria.id}>
                  {categoria.nome}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Campo>

          <Campo id="filtro-dipendente" etichetta="Dipendente">
            <NativeSelect
              id="filtro-dipendente"
              className="w-full"
              value={filtri.dipendenteId}
              onChange={(evento) => cambiaFiltro("dipendenteId", evento.target.value)}
            >
              <NativeSelectOption value="">Tutti</NativeSelectOption>
              {dipendenti.map((dipendente) => (
                <NativeSelectOption key={dipendente.id} value={dipendente.id}>
                  {dipendente.cognome} {dipendente.nome}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Campo>

          <Button variant="outline" onClick={() => applicaFiltri(new URLSearchParams())} disabled={query === ""}>
            Azzera filtri
          </Button>
        </CardContent>
      </Card>

      {errore && <MessaggioErrore className="mb-4">{errore}</MessaggioErrore>}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Completamento per mese e categoria</CardTitle>
          <CardDescription>
            Il mese è quello di assegnazione; le assegnazioni annullate non sono contate. Per scegliere un solo mese
            metti lo stesso mese in "Dal" e "Al".
          </CardDescription>
        </CardHeader>
        <CardContent>
          {inCaricamento ? (
            <p className="text-muted-foreground">Caricamento...</p>
          ) : righe.length === 0 ? (
            !errore && <p className="text-muted-foreground">Nessuna assegnazione con questi filtri.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mese</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Assegnati</TableHead>
                  <TableHead className="text-right">Completati</TableHead>
                  <TableHead className="text-right">Completamento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {righe.map((riga) => (
                  // nessun id per riga: lo compongono mese e categoria
                  <TableRow key={`${riga.mese}-${riga.categoria}`}>
                    <TableCell className="capitalize">{formattaMese(riga.mese)}</TableCell>
                    <TableCell>{riga.categoria}</TableCell>
                    <TableCell className="text-right tabular-nums">{riga.numeroAssegnazioni}</TableCell>
                    <TableCell className="text-right tabular-nums">{riga.numeroCompletamenti}</TableCell>
                    <TableCell>
                      <Percentuale valore={riga.percentualeCompletamento} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow className="font-semibold">
                  <TableCell colSpan={2}>Totale</TableCell>
                  <TableCell className="text-right tabular-nums">{totaleAssegnazioni}</TableCell>
                  <TableCell className="text-right tabular-nums">{totaleCompletamenti}</TableCell>
                  <TableCell>
                    <Percentuale valore={percentualeTotale} />
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default Statistiche;
