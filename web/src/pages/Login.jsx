import { useState } from "react";
import { Link } from "react-router";
import MessaggioErrore from "@/components/MessaggioErrore";
import PaginaAccesso from "@/components/PaginaAccesso";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState("");
  const [inCaricamento, setInCaricamento] = useState(false);

  async function gestisciInvio(evento) {
    evento.preventDefault();
    setErrore("");
    setInCaricamento(true);

    // fetch diretta e non chiamaApi: qui un 401 vuol dire credenziali sbagliate
    try {
      const risposta = await fetch("/api/utenti/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const dati = await risposta.json();

      if (!risposta.ok) {
        setErrore(dati.errore);
        return;
      }
      onLogin(dati);
    } catch {
      setErrore("Impossibile contattare il server");
    } finally {
      setInCaricamento(false);
    }
  }

  return (
    <PaginaAccesso>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Accedi</CardTitle>
          <CardDescription>Inserisci email e password per entrare.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={gestisciInvio} className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                className="h-9"
                placeholder="mario.rossi@azienda.example"
                autoComplete="email"
                required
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
                autoComplete="current-password"
                required
                value={password}
                onChange={(evento) => setPassword(evento.target.value)}
              />
            </div>

            {errore && <MessaggioErrore>{errore}</MessaggioErrore>}

            <Button type="submit" size="lg" className="w-full" disabled={inCaricamento}>
              {inCaricamento ? "Accesso in corso..." : "Accedi"}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Non hai un account?{" "}
            <Link to="/registrazione" className="font-medium text-primary underline-offset-4 hover:underline">
              Registrati
            </Link>
          </p>
        </CardContent>
      </Card>
    </PaginaAccesso>
  );
}

export default Login;
