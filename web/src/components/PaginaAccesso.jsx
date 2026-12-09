import { GraduationCap } from "lucide-react";

// Pagina centrata con il nome dell'app, usata da Login e Registrazione.
function PaginaAccesso({ children }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-4">
      <div className="flex items-center gap-2 text-primary">
        <GraduationCap className="size-8" />
        <span className="text-2xl font-semibold">Academy aziendale</span>
      </div>
      {children}
    </main>
  );
}

export default PaginaAccesso;
