import { Link } from "react-router";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Riquadro della dashboard con un numero, cliccabile verso la sezione collegata.
function SchedaNumero({ etichetta, valore, icona: Icona, colore, a }) {
  return (
    <Link to={a} className="group rounded-xl">
      <Card className="transition-shadow group-hover:shadow-md">
        <CardContent className="flex items-center gap-4">
          <div className={cn("flex size-11 items-center justify-center rounded-lg", colore)}>
            <Icona className="size-5" />
          </div>
          <div>
            <p className="text-2xl font-semibold">{valore}</p>
            <p className="text-sm text-muted-foreground">{etichetta}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default SchedaNumero;
