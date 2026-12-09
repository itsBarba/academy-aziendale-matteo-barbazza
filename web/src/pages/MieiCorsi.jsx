import { CircleCheck, Eye } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { chiamaApi } from "@/api";
import BadgeStato from "@/components/BadgeStato";
import Campo from "@/components/Campo";
import MessaggioErrore from "@/components/MessaggioErrore";
import MessaggioSuccesso from "@/components/MessaggioSuccesso";
import TitoloPagina from "@/components/TitoloPagina";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formattaData } from "@/formato";
import { isAperta, isInRitardo, STATI } from "@/stati";

// non è uno stato dell'API: Assegnati e Scaduti insieme, filtrati qui
const DA_COMPLETARE = "da-completare";

function leggiFiltri(parametri) {
  return {
    stato: parametri.get("stato") ?? "",
    categoriaId: parametri.get("categoriaId") ?? "",
    scadenzaDa: parametri.get("scadenzaDa") ?? "",
    scadenzaA: parametri.get("scadenzaA") ?? "",
  };
}

function percorsoApi(filtri) {
  const parametri = new URLSearchParams();
  for (const [chiave, valore] of Object.entries(filtri)) {
    if (valore && valore !== DA_COMPLETARE) {
      parametri.set(chiave, valore);
    }
  }
  return `/assegnazioni-corsi?${parametri}`;
}

function Voce({ etichetta, children }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{etichetta}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

function MieiCorsi() {
  // i filtri stanno nell'indirizzo: la dashboard può aprire la pagina già filtrata
  const [parametri, setParametri] = useSearchParams();
  const filtri = leggiFiltri(parametri);
  const query = parametri.toString();
  const percorso = percorsoApi(filtri);

  const [categorie, setCategorie] = useState([]);
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [inCaricamento, setInCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [successo, setSuccesso] = useState("");
  const [inDettaglio, setInDettaglio] = useState(null);
  const [daConfermare, setDaConfermare] = useState(null);
  const [inInvio, setInInvio] = useState(false);
  const [aggiornamento, setAggiornamento] = useState(0);

  useEffect(() => {
    chiamaApi("/categorie")
      .then(setCategorie)
      .catch((err) => setErrore(err.message));
  }, []);

  useEffect(() => {
    let valida = true; // ignora le risposte arrivate dopo un altro cambio di filtri
    chiamaApi(percorso)
      .then((dati) => valida && setAssegnazioni(dati))
      .catch((err) => valida && setErrore(err.message))
      .finally(() => valida && setInCaricamento(false));
    return () => {
      valida = false;
    };
  }, [percorso, aggiornamento]);

  function applicaFiltri(nuovi) {
    setParametri(nuovi, { replace: true });
    // "Da completare" filtra nel browser: se il percorso non cambia non si ricarica nulla
    if (percorsoApi(leggiFiltri(nuovi)) !== percorso) {
      setInCaricamento(true);
    }
    setErrore("");
    setSuccesso("");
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

  async function segnaCompletato() {
    const assegnazione = daConfermare;
    setInInvio(true);
    setErrore("");
    setSuccesso("");
    try {
      await chiamaApi(`/assegnazioni-corsi/${assegnazione.id}/completa`, { method: "PUT" });
      setSuccesso(`"${assegnazione.corso.titolo}" segnato come completato.`);
    } catch (err) {
      setErrore(err.message);
    } finally {
      setInInvio(false);
      setDaConfermare(null);
      setInDettaglio(null);
      // si ricarica anche dopo un errore: lo stato potrebbe essere cambiato
      setAggiornamento((n) => n + 1);
    }
  }

  const visibili = filtri.stato === DA_COMPLETARE ? assegnazioni.filter(isAperta) : assegnazioni;

  return (
    <>
      <TitoloPagina titolo="I miei corsi" descrizione="I corsi che ti sono stati assegnati, con scadenze e stato." />

      {errore && <MessaggioErrore className="mb-4">{errore}</MessaggioErrore>}
      {successo && <MessaggioSuccesso className="mb-4">{successo}</MessaggioSuccesso>}

      <Card className="mb-4">
        <CardContent className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Campo id="filtro-stato" etichetta="Stato">
            <NativeSelect
              id="filtro-stato"
              className="w-full"
              value={filtri.stato}
              onChange={(evento) => cambiaFiltro("stato", evento.target.value)}
            >
              <NativeSelectOption value="">Tutti</NativeSelectOption>
              <NativeSelectOption value={DA_COMPLETARE}>Da completare (anche scaduti)</NativeSelectOption>
              {STATI.map((stato) => (
                <NativeSelectOption key={stato} value={stato}>
                  {stato}
                </NativeSelectOption>
              ))}
            </NativeSelect>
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

          <Campo id="filtro-scadenza-da" etichetta="Scadenza dal">
            <Input
              id="filtro-scadenza-da"
              type="date"
              value={filtri.scadenzaDa}
              onChange={(evento) => cambiaFiltro("scadenzaDa", evento.target.value)}
            />
          </Campo>

          <Campo id="filtro-scadenza-a" etichetta="Scadenza al">
            <Input
              id="filtro-scadenza-a"
              type="date"
              min={filtri.scadenzaDa || undefined}
              value={filtri.scadenzaA}
              onChange={(evento) => cambiaFiltro("scadenzaA", evento.target.value)}
            />
          </Campo>

          <Button variant="outline" onClick={() => applicaFiltri(new URLSearchParams())} disabled={query === ""}>
            Azzera filtri
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          {inCaricamento ? (
            <p className="text-muted-foreground">Caricamento...</p>
          ) : visibili.length === 0 ? (
            <p className="text-muted-foreground">
              {query === "" ? "Non hai ancora corsi assegnati." : "Nessun corso con questi filtri."}
            </p>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted-foreground">
                {visibili.length === 1 ? "1 corso" : `${visibili.length} corsi`}
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Corso</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Durata</TableHead>
                    <TableHead>Assegnato il</TableHead>
                    <TableHead>Scadenza</TableHead>
                    <TableHead>Stato</TableHead>
                    <TableHead>Completato il</TableHead>
                    <TableHead className="text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibili.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="whitespace-normal">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{a.corso.titolo}</span>
                          {a.corso.obbligatorio && <Badge variant="outline">Obbligatorio</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>{a.categoria.nome}</TableCell>
                      <TableCell>{a.corso.durataOre} ore</TableCell>
                      <TableCell>{formattaData(a.dataAssegnazione)}</TableCell>
                      <TableCell className={a.stato === "Scaduto" ? "text-destructive" : undefined}>
                        {formattaData(a.dataScadenza)}
                      </TableCell>
                      <TableCell>
                        <BadgeStato stato={a.stato} />
                      </TableCell>
                      <TableCell>
                        {a.dataCompletamento ? formattaData(a.dataCompletamento) : "—"}
                        {isInRitardo(a) && <span className="ml-2 text-xs text-destructive">in ritardo</span>}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          {/* solo icona: con 8 colonne il testo farebbe uscire la tabella */}
                          <Button
                            variant="outline"
                            size="icon-sm"
                            aria-label="Dettaglio"
                            title="Dettaglio"
                            onClick={() => setInDettaglio(a)}
                          >
                            <Eye />
                          </Button>
                          {isAperta(a) && (
                            <Button size="sm" onClick={() => setDaConfermare(a)}>
                              <CircleCheck />
                              Segna completato
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={inDettaglio !== null} onOpenChange={(aperto) => !aperto && setInDettaglio(null)}>
        {inDettaglio && (
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-lg">{inDettaglio.corso.titolo}</DialogTitle>
              <DialogDescription>
                {inDettaglio.categoria.nome} · {inDettaglio.corso.durataOre} ore
                {inDettaglio.corso.obbligatorio && " · obbligatorio"}
              </DialogDescription>
            </DialogHeader>

            <p className="text-sm">{inDettaglio.corso.descrizione ?? "Nessuna descrizione."}</p>

            <dl className="grid grid-cols-2 gap-4 rounded-lg bg-muted/60 p-3 text-sm">
              <Voce etichetta="Assegnato il">{formattaData(inDettaglio.dataAssegnazione)}</Voce>
              <Voce etichetta="Scadenza">{formattaData(inDettaglio.dataScadenza)}</Voce>
              <Voce etichetta="Stato">
                <BadgeStato stato={inDettaglio.stato} />
              </Voce>
              <Voce etichetta="Completato il">
                {inDettaglio.dataCompletamento ? formattaData(inDettaglio.dataCompletamento) : "—"}
                {isInRitardo(inDettaglio) && <span className="ml-2 text-xs text-destructive">in ritardo</span>}
              </Voce>
            </dl>

            {inDettaglio.stato === "Scaduto" && (
              <p className="text-sm text-destructive">
                La scadenza è passata: puoi comunque segnarlo come completato, risulterà in ritardo.
              </p>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setInDettaglio(null)}>
                Chiudi
              </Button>
              {isAperta(inDettaglio) && (
                <Button onClick={() => setDaConfermare(inDettaglio)}>
                  <CircleCheck />
                  Segna completato
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <AlertDialog
        open={daConfermare !== null}
        onOpenChange={(aperto) => !aperto && !inInvio && setDaConfermare(null)}
      >
        {daConfermare && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Segnare il corso come completato?</AlertDialogTitle>
              <AlertDialogDescription>
                "{daConfermare.corso.titolo}" risulterà completato con la data di oggi. L'operazione non si può
                annullare.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={inInvio}>Annulla</AlertDialogCancel>
              {/* preventDefault: la finestra resta aperta finché la chiamata non finisce */}
              <AlertDialogAction
                disabled={inInvio}
                onClick={(evento) => {
                  evento.preventDefault();
                  segnaCompletato();
                }}
              >
                {inInvio ? "Salvataggio..." : "Segna completato"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </>
  );
}

export default MieiCorsi;
