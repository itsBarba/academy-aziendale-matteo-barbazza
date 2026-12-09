import { useState } from "react";
import { chiamaApi } from "@/api";
import Campo from "@/components/Campo";
import MessaggioErrore from "@/components/MessaggioErrore";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

// corso: quello da modificare, oppure null per crearne uno nuovo.
function FormCorso({ corso, categorie, onSalvato, onAnnulla }) {
  const [titolo, setTitolo] = useState(corso?.titolo ?? "");
  const [descrizione, setDescrizione] = useState(corso?.descrizione ?? "");
  const [categoriaId, setCategoriaId] = useState(corso?.categoria.id ?? "");
  const [durataOre, setDurataOre] = useState(corso?.durataOre ?? "");
  const [obbligatorio, setObbligatorio] = useState(corso?.obbligatorio ?? false);
  const [errore, setErrore] = useState("");
  const [inInvio, setInInvio] = useState(false);

  async function gestisciInvio(evento) {
    evento.preventDefault();
    setErrore("");
    setInInvio(true);
    try {
      const salvato = await chiamaApi(corso ? `/corsi/${corso.id}` : "/corsi", {
        method: corso ? "PUT" : "POST",
        body: {
          titolo,
          descrizione,
          // select e campo numerico danno stringhe, l'API vuole numeri
          categoriaId: Number(categoriaId),
          durataOre: Number(durataOre),
          obbligatorio,
        },
      });
      onSalvato(salvato);
    } catch (err) {
      setErrore(err.message);
      setInInvio(false);
    }
  }

  return (
    <form onSubmit={gestisciInvio} className="grid gap-4">
      <Campo id="corso-titolo" etichetta="Titolo">
        <Input
          id="corso-titolo"
          required
          maxLength={150}
          value={titolo}
          onChange={(evento) => setTitolo(evento.target.value)}
        />
      </Campo>

      <Campo id="corso-descrizione" etichetta="Descrizione (facoltativa)">
        <Textarea
          id="corso-descrizione"
          rows={4}
          maxLength={2000}
          value={descrizione}
          onChange={(evento) => setDescrizione(evento.target.value)}
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="corso-categoria" etichetta="Categoria">
          <NativeSelect
            id="corso-categoria"
            className="w-full"
            required
            value={categoriaId}
            onChange={(evento) => setCategoriaId(evento.target.value)}
          >
            <NativeSelectOption value="">Scegli...</NativeSelectOption>
            {categorie.map((categoria) => (
              <NativeSelectOption key={categoria.id} value={categoria.id}>
                {categoria.nome}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Campo>

        <Campo id="corso-durata" etichetta="Durata (ore)">
          <Input
            id="corso-durata"
            type="number"
            required
            min={1}
            max={1000}
            step={1}
            value={durataOre}
            onChange={(evento) => setDurataOre(evento.target.value)}
          />
        </Campo>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="corso-obbligatorio"
          checked={obbligatorio}
          onCheckedChange={(valore) => setObbligatorio(valore === true)}
        />
        <Label htmlFor="corso-obbligatorio">Corso obbligatorio</Label>
      </div>

      {errore && <MessaggioErrore>{errore}</MessaggioErrore>}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onAnnulla} disabled={inInvio}>
          Annulla
        </Button>
        <Button type="submit" disabled={inInvio}>
          {inInvio ? "Salvataggio..." : corso ? "Salva modifiche" : "Crea corso"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default FormCorso;
