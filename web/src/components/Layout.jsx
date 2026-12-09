import {
  BookOpen,
  ChartColumn,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Users,
} from "lucide-react";
import { Navigate, NavLink, Outlet } from "react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MENU = {
  Dipendente: [
    { percorso: "/", etichetta: "Dashboard", icona: LayoutDashboard },
    { percorso: "/miei-corsi", etichetta: "I miei corsi", icona: BookOpen },
  ],
  Referente: [
    { percorso: "/", etichetta: "Dashboard", icona: LayoutDashboard },
    { percorso: "/corsi", etichetta: "Corsi", icona: BookOpen },
    { percorso: "/assegnazioni", etichetta: "Assegnazioni", icona: ClipboardList },
    { percorso: "/dipendenti", etichetta: "Dipendenti", icona: Users },
    { percorso: "/statistiche", etichetta: "Statistiche", icona: ChartColumn },
  ],
};

// Cornice delle pagine riservate: senza utente si torna al login.
function Layout({ utente, onEsci }) {
  if (!utente) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-svh">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <span className="flex items-center gap-2 font-semibold text-primary">
            <GraduationCap className="size-6" />
            Academy aziendale
          </span>

          {/* su schermi piccoli il menu va su una riga sua, sotto */}
          <nav className="order-last flex w-full flex-wrap gap-1 md:order-none md:w-auto">
            {(MENU[utente.ruolo] ?? []).map(({ percorso, etichetta, icona: Icona }) => (
              <NavLink
                key={percorso}
                to={percorso}
                end
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )
                }
              >
                <Icona className="size-4" />
                {etichetta}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="text-right text-sm leading-tight">
              <p className="font-medium">
                {utente.nome} {utente.cognome}
              </p>
              <p className="text-xs text-muted-foreground">{utente.ruolo}</p>
            </div>
            <Button variant="outline" size="sm" onClick={onEsci}>
              <LogOut />
              Esci
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
