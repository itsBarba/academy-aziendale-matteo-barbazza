import { Ban, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { chiamaApi } from "@/api";
import Campo from "@/components/Campo";
import FormCorso from "@/components/FormCorso";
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const MESSAGGI = {
  attiva: (titolo) => `"${titolo}" è di nuovo attivo e si può assegnare.`,
  disattiva: (titolo) => `"${titolo}" disattivato: non sarà più proposto per nuove assegnazioni.`,
  elimina: (titolo) => `"${titolo}" eliminato.`,
};

const CONFERME = {
  disattiva: {
    titolo: "Disattivare il corso?",
    testo: "non sarà più proposto per nuove assegnazioni. Le assegnazioni già fatte restano valide e potrai riattivarlo quando vuoi.",
    bottone: "Disattiva",
  },
  elimina: {
    titolo: "Eliminare il corso?",
    testo: "sarà eliminato definitivamente dal catalogo.",
    bottone: "Elimina",
  },
};

function leggiFiltri(parametri) {
  return {
    categoriaId: parametri.get("categoriaId") ?? "",
    attivo: parametri.get("attivo") ?? "",
  };
}

function percorsoApi(filtri) {
  const parametri = new URLSearchParams();
  for (const [chiave, valore] of Object.entries(filtri)) {
    if (valore) {
      parametri.set(chiave, valore);
    }
  }
  return `/corsi?${parametri}`;
}

function CatalogoCorsi() {
  const [parametri, setParametri] = useSearchParams();
  const filtri = leggiFiltri(parametri);
  const query = parametri.toString();
  const percorso = percorsoApi(filtri);

  const [categorie, setCategorie] = useState([]);
  const [corsi, setCorsi] = useState([]);
  const [inCaricamento, setInCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [successo, setSuccesso] = useState("");
  const [formAperto, setFormAperto] = useState(false);
  const [inModifica, setInModifica] = useState(null);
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
      .then((dati) => valida && setCorsi(dati))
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

  function cambiaFiltro(chiave, valore) {
    const nuovi = new URLSearchParams(parametri);
    if (valore) {
      nuovi.set(chiave, valore);
    } else {
      nuovi.delete(chiave);
    }
    applicaFiltri(nuovi);
  }

  function apriForm(corso) {
    setInModifica(corso);
    setFormAperto(true);
    setErrore("");
    setSuccesso("");
  }

  function corsoSalvato(corso) {
    setFormAperto(false);
    setSuccesso(inModifica ? `"${corso.titolo}" modificato.` : `"${corso.titolo}" aggiunto al catalogo.`);
    setAggiornamento((n) => n + 1);
  }

  async function eseguiAzione(corso, azione) {
    setInInvio(true);
    setErrore("");
    setSuccesso("");
    try {
      if (azione === "elimina") {
        await chiamaApi(`/corsi/${corso.id}`, { method: "DELETE" });
      } else {
        await chiamaApi(`/corsi/${corso.id}/${azione}`, { method: "PUT" });
      }
      setSuccesso(MESSAGGI[azione](corso.titolo));
    } catch (err) {
      setErrore(err.message);
    } finally {
      setInInvio(false);
      setDaConfermare(null);
      // si ricarica anche dopo un errore: qualcun altro potrebbe aver cambiato il corso
      setAggiornamento((n) => n + 1);
    }
  }

  const conferma = daConfermare && CONFERME[daConfermare.azione];

  return (
    <>
      <TitoloPagina titolo="Catalogo corsi" descrizione="I corsi dell'Academy: creali, modificali e scegli quali proporre.">
        <Button onClick={() => apriForm(null)}>
          <Plus />
          Nuovo corso
        </Button>
      </TitoloPagina>

      {errore && <MessaggioErrore className="mb-4">{errore}</MessaggioErrore>}
      {successo && <MessaggioSuccesso className="mb-4">{successo}</MessaggioSuccesso>}

      <Card className="mb-4">
        <CardContent className="grid items-end gap-4 sm:grid-cols-3">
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

          <Campo id="filtro-attivo" etichetta="Stato">
            <NativeSelect
              id="filtro-attivo"
              className="w-full"
              value={filtri.attivo}
              onChange={(evento) => cambiaFiltro("attivo", evento.target.value)}
            >
              <NativeSelectOption value="">Tutti</NativeSelectOption>
              <NativeSelectOption value="true">Attivi</NativeSelectOption>
              <NativeSelectOption value="false">Non attivi</NativeSelectOption>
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
          ) : corsi.length === 0 ? (
            <p className="text-muted-foreground">
              {query === "" ? "Il catalogo è vuoto." : "Nessun corso con questi filtri."}
            </p>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted-foreground">
                {corsi.length === 1 ? "1 corso" : `${corsi.length} corsi`}
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Corso</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Durata</TableHead>
                    <TableHead>Assegnazioni</TableHead>
                    <TableHead>Stato</TableHead>
                    <TableHead className="text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {corsi.map((corso) => (
                    <TableRow key={corso.id}>
                      <TableCell className="max-w-md whitespace-normal">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{corso.titolo}</span>
                          {corso.obbligatorio && <Badge variant="outline">Obbligatorio</Badge>}
                        </div>
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {corso.descrizione ?? "Nessuna descrizione."}
                        </p>
                      </TableCell>
                      <TableCell>{corso.categoria.nome}</TableCell>
                      <TableCell>{corso.durataOre} ore</TableCell>
                      <TableCell>{corso.numeroAssegnazioni}</TableCell>
                      <TableCell>
                        {corso.attivo ? (
                          <Badge className="bg-primary/10 text-primary">Attivo</Badge>
                        ) : (
                          <Badge className="bg-muted text-muted-foreground">Non attivo</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => apriForm(corso)}>
                            <Pencil />
                            Modifica
                          </Button>
                          {corso.attivo ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDaConfermare({ corso, azione: "disattiva" })}
                            >
                              <Ban />
                              Disattiva
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={inInvio}
                              onClick={() => eseguiAzione(corso, "attiva")}
                            >
                              <RotateCcw />
                              Attiva
                            </Button>
                          )}
                          {/* un bottone disattivato non mostra il title: lo porta lo span */}
                          <span
                            title={
                              corso.numeroAssegnazioni > 0
                                ? "Ha assegnazioni collegate: non si può eliminare, solo disattivare"
                                : undefined
                            }
                          >
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={corso.numeroAssegnazioni > 0}
                              onClick={() => setDaConfermare({ corso, azione: "elimina" })}
                            >
                              <Trash2 />
                              Elimina
                            </Button>
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="mt-3 text-xs text-muted-foreground">
                Un corso con assegnazioni collegate non si può eliminare: si può solo disattivare. I corsi non attivi
                non vengono proposti per nuove assegnazioni.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={formAperto} onOpenChange={setFormAperto}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg">{inModifica ? "Modifica corso" : "Nuovo corso"}</DialogTitle>
            <DialogDescription>
              {inModifica ? `Stai modificando "${inModifica.titolo}".` : "Il nuovo corso sarà subito attivo."}
            </DialogDescription>
          </DialogHeader>
          <FormCorso
            corso={inModifica}
            categorie={categorie}
            onSalvato={corsoSalvato}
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
                "{daConfermare.corso.titolo}" {conferma.testo}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={inInvio}>Annulla</AlertDialogCancel>
              {/* preventDefault: la finestra resta aperta finché la chiamata non finisce */}
              <AlertDialogAction
                variant={daConfermare.azione === "elimina" ? "destructive" : "default"}
                disabled={inInvio}
                onClick={(evento) => {
                  evento.preventDefault();
                  eseguiAzione(daConfermare.corso, daConfermare.azione);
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

export default CatalogoCorsi;
