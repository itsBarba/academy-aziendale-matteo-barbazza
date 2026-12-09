import { useState } from "react";
import { Link } from "react-router";
import MessaggioErrore from "@/components/MessaggioErrore";
import PaginaAccesso from "@/components/PaginaAccesso";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

async function inviaJson(percorso, corpo) {
  const risposta = await fetch(percorso, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  return { ok: risposta.ok, dati: await risposta.json() };
}

function Registrazione({ onLogin }) {
  const [nome, setNome] = useState("");
  const [cognome, setCognome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confermaPassword, setConfermaPassword] = useState("");
  const [errore, setErrore] = useState("");
  const [inCaricamento, setInCaricamento] = useState(false);

  async function gestisciInvio(evento) {
    evento.preventDefault();
    setErrore("");

    if (password !== confermaPassword) {
      setErrore("Le due password non coincidono");
      return;
    }

    setInCaricamento(true);
    try {
      // la conferma della password non viene spedita
      const registrazione = await inviaJson("/api/utenti/register", { nome, cognome, email, password });
      if (!registrazione.ok) {
        setErrore(registrazione.dati.errore);
        return;
      }

      // registrazione riuscita: si entra subito con le stesse credenziali
      const login = await inviaJson("/api/utenti/login", { email, password });
      if (!login.ok) {
        setErrore("Registrazione completata, ma l'accesso non è riuscito: prova dal login");
        return;
      }
      onLogin(login.dati);
    } catch {
      setErrore("Impossibile contattare il server");
    } finally {
      setInCaricamento(false);
    }
  }

  return (
    <PaginaAccesso>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Crea un account</CardTitle>
          <CardDescription>Registrati come dipendente per vedere i tuoi corsi.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={gestisciInvio} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="nome">Nome</Label>
                <Input
                  id="nome"
                  className="h-9"
                  placeholder="Mario"
                  autoComplete="given-name"
                  required
                  maxLength={50}
                  value={nome}
                  onChange={(evento) => setNome(evento.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cognome">Cognome</Label>
                <Input
                  id="cognome"
                  className="h-9"
                  placeholder="Rossi"
                  autoComplete="family-name"
                  required
                  maxLength={50}
                  value={cognome}
                  onChange={(evento) => setCognome(evento.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                className="h-9"
                placeholder="mario.rossi@azienda.example"
                autoComplete="email"
                required
                maxLength={100}
                value={email}
                onChange={(evento) => setEmail(evento.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                className="h-9"
                placeholder="almeno 8 caratteri"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(evento) => setPassword(evento.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="confermaPassword">Conferma password</Label>
              <Input
                id="confermaPassword"
                type="password"
                className="h-9"
                autoComplete="new-password"
                required
                maxLength={72}
                value={confermaPassword}
                onChange={(evento) => setConfermaPassword(evento.target.value)}
              />
            </div>

            {errore && <MessaggioErrore>{errore}</MessaggioErrore>}

            <Button type="submit" size="lg" className="w-full" disabled={inCaricamento}>
              {inCaricamento ? "Registrazione in corso..." : "Registrati"}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Hai già un account?{" "}
            <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
              Accedi
            </Link>
          </p>
        </CardContent>
      </Card>
    </PaginaAccesso>
  );
}

export default Registrazione;
