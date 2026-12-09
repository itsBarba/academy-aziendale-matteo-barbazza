import { Label } from "@/components/ui/label";

// Etichetta + controllo di un form o di un filtro.
function Campo({ id, etichetta, children }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{etichetta}</Label>
      {children}
    </div>
  );
}

export default Campo;
