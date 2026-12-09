import { CircleX, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { chiamaApi } from "@/api";
import BadgeStato from "@/components/BadgeStato";
import Campo from "@/components/Campo";
import FormAssegnazione from "@/components/FormAssegnazione";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formattaData } from "@/formato";
import { isAperta, isInRitardo, STATI } from "@/stati";

// "Sicurezza sul lavoro" a Mario Rossi
function descrivi(assegnazione) {
  return `"${assegnazione.corso.titolo}" a ${assegnazione.dipendente.nome} ${assegnazione.dipendente.cognome}`;
}

const CONFERME = {
  annulla: {
    titolo: "Annullare l'assegnazione?",
    testo: "resterà nell'elenco come Annullata e non conterà più nelle statistiche.",
    bottone: "Annulla assegnazione",
    messaggio: "annullata",
  },
  elimina: {
    titolo: "Eliminare l'assegnazione?",
    testo: "sarà cancellata definitivamente e sparirà anche dalle statistiche.",
    bottone: "Elimina",
    messaggio: "eliminata",
  },
};

function leggiFiltri(parametri) {
  return {
    stato: parametri.get("stato") ?? "",
    dipendenteId: parametri.get("dipendenteId") ?? "",
    categoriaId: parametri.get("categoriaId") ?? "",
    corsoId: parametri.get("corsoId") ?? "",
  };
}

function percorsoApi(filtri) {
  const parametri = new URLSearchParams();
  for (const [chiave, valore] of Object.entries(filtri)) {
    if (valore) {
      parametri.set(chiave, valore);
    }
  }
  return `/assegnazioni-corsi?${parametri}`;
}

function Assegnazioni() {
  // i filtri stanno nell'indirizzo: la dashboard può aprire la pagina già filtrata
  const [parametri, setParametri] = useSearchParams();
  const filtri = leggiFiltri(parametri);
  const query = parametri.toString();
  const percorso = percorsoApi(filtri);

  const [categorie, setCategorie] = useState([]);
  const [corsi, setCorsi] = useState([]);
  const [dipendenti, setDipendenti] = useState([]);
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [inCaricamento, setInCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [successo, setSuccesso] = useState("");
  const [formAperto, setFormAperto] = useState(false);
  const [inModifica, setInModifica] = useState(null);
  const [daConfermare, setDaConfermare] = useState(null);
  const [inInvio, setInInvio] = useState(false);
  const [aggiornamento, setAggiornamento] = useState(0);

  // elenchi per filtri e form: tutti i corsi, anche i non attivi (il form propone solo gli attivi)
  useEffect(() => {
    Promise.all([chiamaApi("/categorie"), chiamaApi("/corsi"), chiamaApi("/utenti/dipendenti")])
      .then(([tutteCategorie, tuttiCorsi, tuttiDipendenti]) => {
        setCategorie(tutteCategorie);
        setCorsi(tuttiCorsi);
        setDipendenti(tuttiDipendenti);
      })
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
    if (percorsoApi(leggiFiltri(nuovi)) !== percorso) {
      setInCaricamento(true);
    }
    setErrore("");
    setSuccesso("");
  }

  // cambi: { chiave: valore }, un valore vuoto toglie il filtro
  function cambiaFiltri(cambi) {
    const nuovi = new URLSearchParams(parametri);
    for (const [chiave, valore] of Object.entries(cambi)) {
      if (valore) {
        nuovi.set(chiave, valore);
      } else {
        nuovi.delete(chiave);
      }
    }
    applicaFiltri(nuovi);
  }

  function apriForm(assegnazione) {
    setInModifica(assegnazione);
    setFormAperto(true);
    setErrore("");
    setSuccesso("");
  }

  function assegnazioneSalvata(assegnazione) {
    setFormAperto(false);
    setSuccesso(
      inModifica
        ? `Assegnazione di ${descrivi(assegnazione)} modificata.`
        : `Assegnato ${descrivi(assegnazione)}.`,
    );
    setAggiornamento((n) => n + 1);
  }

  async function eseguiAzione(assegnazione, azione) {
    setInInvio(true);
    setErrore("");
    setSuccesso("");
    try {
      if (azione === "elimina") {
        await chiamaApi(`/assegnazioni-corsi/${assegnazione.id}`, { method: "DELETE" });
      } else {
        await chiamaApi(`/assegnazioni-corsi/${assegnazione.id}/annulla`, { method: "PUT" });
      }
      setSuccesso(`Assegnazione di ${descrivi(assegnazione)} ${CONFERME[azione].messaggio}.`);
    } catch (err) {
      setErrore(err.message);
    } finally {
      setInInvio(false);
      setDaConfermare(null);
      // si ricarica anche dopo un errore: lo stato potrebbe essere cambiato
      setAggiornamento((n) => n + 1);
    }
  }

  // con una categoria scelta, il filtro corso propone solo i suoi corsi
  const corsiFiltro = filtri.categoriaId
    ? corsi.filter((corso) => String(corso.categoria.id) === filtri.categoriaId)
    : corsi;
  const conferma = daConfermare && CONFERME[daConfermare.azione];

  return (
    <>
      <TitoloPagina titolo="Assegnazioni" descrizione="I corsi assegnati ai dipendenti, con scadenze e stato.">
        <Button onClick={() => apriForm(null)}>
          <Plus />
          Nuova assegnazione
        </Button>
      </TitoloPagina>

      {errore && <MessaggioErrore className="mb-4">{errore}</MessaggioErrore>}
      {successo && <MessaggioSuccesso className="mb-4">{successo}</MessaggioSuccesso>}

      <Card className="mb-4">
        <CardContent className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Campo id="filtro-stato" etichetta="Stato">
            <NativeSelect
              id="filtro-stato"
              className="w-full"
              value={filtri.stato}
              onChange={(evento) => cambiaFiltri({ stato: evento.target.value })}
            >
              <NativeSelectOption value="">Tutti</NativeSelectOption>
              {STATI.map((stato) => (
                <NativeSelectOption key={stato} value={stato}>
                  {stato}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Campo>

          <Campo id="filtro-dipendente" etichetta="Dipendente">
            <NativeSelect
              id="filtro-dipendente"
              className="w-full"
              value={filtri.dipendenteId}
              onChange={(evento) => cambiaFiltri({ dipendenteId: evento.target.value })}
            >
              <NativeSelectOption value="">Tutti</NativeSelectOption>
              {dipendenti.map((dipendente) => (
                <NativeSelectOption key={dipendente.id} value={dipendente.id}>
                  {dipendente.cognome} {dipendente.nome}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Campo>

          <Campo id="filtro-categoria" etichetta="Categoria">
            <NativeSelect
              id="filtro-categoria"
              className="w-full"
              value={filtri.categoriaId}
              // il corso scelto potrebbe non essere della nuova categoria: si toglie
              onChange={(evento) => cambiaFiltri({ categoriaId: evento.target.value, corsoId: "" })}
            >
              <NativeSelectOption value="">Tutte</NativeSelectOption>
              {categorie.map((categoria) => (
                <NativeSelectOption key={categoria.id} value={categoria.id}>
                  {categoria.nome}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Campo>

          <Campo id="filtro-corso" etichetta="Corso">
            <NativeSelect
              id="filtro-corso"
              className="w-full"
              value={filtri.corsoId}
              onChange={(evento) => cambiaFiltri({ corsoId: evento.target.value })}
            >
              <NativeSelectOption value="">Tutti</NativeSelectOption>
              {corsiFiltro.map((corso) => (
                <NativeSelectOption key={corso.id} value={corso.id}>
                  {corso.titolo}
                </NativeSelectOption>
              ))}
            </NativeSelect>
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
          ) : assegnazioni.length === 0 ? (
            <p className="text-muted-foreground">
              {query === "" ? "Non ci sono ancora assegnazioni." : "Nessuna assegnazione con questi filtri."}
            </p>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted-foreground">
                {assegnazioni.length === 1 ? "1 assegnazione" : `${assegnazioni.length} assegnazioni`}
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Dipendente</TableHead>
                    <TableHead>Corso</TableHead>
                    <TableHead>Assegnato il</TableHead>
                    <TableHead>Scadenza</TableHead>
                    <TableHead>Stato</TableHead>
                    <TableHead>Completato il</TableHead>
                    <TableHead className="text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assegnazioni.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <p className="font-medium">
                          {a.dipendente.nome} {a.dipendente.cognome}
                        </p>
                        <p className="text-xs text-muted-foreground">{a.dipendente.email}</p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{a.corso.titolo}</p>
                        <p className="text-xs text-muted-foreground">{a.categoria.nome}</p>
                      </TableCell>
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
                        {/* solo icone: con 7 colonne i bottoni con testo uscirebbero dalla tabella */}
                        <div className="flex justify-end gap-2">
                          {isAperta(a) && (
                            <>
                              <Button
                                variant="outline"
                                size="icon-sm"
                                aria-label="Modifica"
                                title="Modifica"
                                onClick={() => apriForm(a)}
                              >
                                <Pencil />
                              </Button>
                              <Button
                                variant="outline"
                                size="icon-sm"
                                aria-label="Annulla"
                                title="Annulla"
                                onClick={() => setDaConfermare({ assegnazione: a, azione: "annulla" })}
                              >
                                <CircleX />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="destructive"
                            size="icon-sm"
                            aria-label="Elimina"
                            title="Elimina"
                            onClick={() => setDaConfermare({ assegnazione: a, azione: "elimina" })}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="mt-3 text-xs text-muted-foreground">
                Si possono modificare o annullare solo le assegnazioni aperte (Assegnato o Scaduto).
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={formAperto} onOpenChange={setFormAperto}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg">{inModifica ? "Modifica assegnazione" : "Nuova assegnazione"}</DialogTitle>
            <DialogDescription>Vengono proposti solo i corsi attivi.</DialogDescription>
          </DialogHeader>
          <FormAssegnazione
            assegnazione={inModifica}
            corsi={corsi}
            categorie={categorie}
            dipendenti={dipendenti}
            onSalvata={assegnazioneSalvata}
            onAnnulla={() => setFormAperto(false)}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={daConfermare !== null}
        onOpenChange={(aperto) => !aperto && !inInvio && setDaConfermare(null)}
      >
        {daConfermare && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{conferma.titolo}</AlertDialogTitle>
              <AlertDialogDescription>
                L'assegnazione di {descrivi(daConfermare.assegnazione)} {conferma.testo}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              {/* "Indietro" e non "Annulla", che qui è l'azione stessa */}
              <AlertDialogCancel disabled={inInvio}>Indietro</AlertDialogCancel>
              {/* preventDefault: la finestra resta aperta finché la chiamata non finisce */}
              <AlertDialogAction
                variant={daConfermare.azione === "elimina" ? "destructive" : "default"}
                disabled={inInvio}
                onClick={(evento) => {
                  evento.preventDefault();
                  eseguiAzione(daConfermare.assegnazione, daConfermare.azione);
                }}
              >
                {inInvio ? "Attendere..." : conferma.bottone}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </>
  );
}

export default Assegnazioni;
