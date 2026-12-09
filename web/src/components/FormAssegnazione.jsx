import { useState } from "react";
import { chiamaApi } from "@/api";
import Campo from "@/components/Campo";
import MessaggioErrore from "@/components/MessaggioErrore";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { oggi } from "@/formato";

// assegnazione: quella da modificare, oppure null per crearne una nuova.
function FormAssegnazione({ assegnazione, corsi, categorie, dipendenti, onSalvata, onAnnulla }) {
  const [dipendenteId, setDipendenteId] = useState(assegnazione?.dipendente.id ?? "");
  const [corsoId, setCorsoId] = useState(assegnazione?.corso.id ?? "");
  const [dataAssegnazione, setDataAssegnazione] = useState(assegnazione?.dataAssegnazione ?? oggi());
  const [dataScadenza, setDataScadenza] = useState(assegnazione?.dataScadenza ?? "");
  const [errore, setErrore] = useState("");
  const [inInvio, setInInvio] = useState(false);

  // solo i corsi attivi; in modifica anche quello attuale, se nel frattempo è stato disattivato
  const proponibili = corsi.filter((corso) => corso.attivo || corso.id === assegnazione?.corso.id);

  async function gestisciInvio(evento) {
    evento.preventDefault();
    setErrore("");
    setInInvio(true);
    try {
      const salvata = await chiamaApi(assegnazione ? `/assegnazioni-corsi/${assegnazione.id}` : "/assegnazioni-corsi", {
        method: assegnazione ? "PUT" : "POST",
        body: {
          corsoId: Number(corsoId),
          dipendenteId: Number(dipendenteId),
          dataAssegnazione,
          dataScadenza,
        },
      });
      onSalvata(salvata);
    } catch (err) {
      setErrore(err.message);
      setInInvio(false);
    }
  }

  return (
    <form onSubmit={gestisciInvio} className="grid gap-4">
      <Campo id="assegnazione-dipendente" etichetta="Dipendente">
        <NativeSelect
          id="assegnazione-dipendente"
          className="w-full"
          required
          value={dipendenteId}
          onChange={(evento) => setDipendenteId(evento.target.value)}
        >
          <NativeSelectOption value="">Scegli...</NativeSelectOption>
          {dipendenti.map((dipendente) => (
            <NativeSelectOption key={dipendente.id} value={dipendente.id}>
              {dipendente.cognome} {dipendente.nome}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Campo>

      <Campo id="assegnazione-corso" etichetta="Corso">
        <NativeSelect
          id="assegnazione-corso"
          className="w-full"
          required
          value={corsoId}
          onChange={(evento) => setCorsoId(evento.target.value)}
        >
          <NativeSelectOption value="">Scegli...</NativeSelectOption>
          {categorie.map((categoria) => {
            const delGruppo = proponibili.filter((corso) => corso.categoria.id === categoria.id);
            return (
              delGruppo.length > 0 && (
                <NativeSelectOptGroup key={categoria.id} label={categoria.nome}>
                  {delGruppo.map((corso) => (
                    <NativeSelectOption key={corso.id} value={corso.id}>
                      {corso.titolo}
                      {!corso.attivo && " (non attivo)"}
                    </NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              )
            );
          })}
        </NativeSelect>
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="assegnazione-data" etichetta="Data di assegnazione">
          <Input
            id="assegnazione-data"
            type="date"
            required
            value={dataAssegnazione}
            onChange={(evento) => setDataAssegnazione(evento.target.value)}
          />
        </Campo>

        <Campo id="assegnazione-scadenza" etichetta="Scadenza">
          <Input
            id="assegnazione-scadenza"
            type="date"
            required
            min={dataAssegnazione || undefined}
            value={dataScadenza}
            onChange={(evento) => setDataScadenza(evento.target.value)}
          />
        </Campo>
      </div>

      {errore && <MessaggioErrore>{errore}</MessaggioErrore>}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onAnnulla} disabled={inInvio}>
          Annulla
        </Button>
        <Button type="submit" disabled={inInvio}>
          {inInvio ? "Salvataggio..." : assegnazione ? "Salva modifiche" : "Assegna corso"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default FormAssegnazione;
