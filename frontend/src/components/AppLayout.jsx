import { NavLink } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import LoadingSpinner from "./LoadingSpinner";

const tabs = [
  { to: "/", label: "Dashboard" },
  { to: "/closet", label: "Mi Closet" },
  { to: "/outfit", label: "Generar Outfit" },
  { to: "/style", label: "Mi Estilo" },
];

function AppLayout({ children, loading }) {
  return (
    <div className="min-h-screen text-foreground">
      <div className="container flex flex-col gap-6 py-6">
        <header className="rounded-2xl border bg-card/90 p-4 shadow-lg shadow-primary/5 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary/20 text-primary">
                <Sparkles className="size-5" />
              </span>
              <div className="flex flex-col">
                <h1 className="text-3xl text-card-foreground">DressMeAI</h1>
                <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
                  AI styled. You, perfected.
                </p>
              </div>
            </div>
            <span className="rounded-full border bg-background/60 px-3 py-1 text-xs text-muted-foreground">
              Dark Mode
            </span>
          </div>

          <Separator className="my-4" />

          <nav className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) =>
                  cn(
                    buttonVariants({ variant: "ghost" }),
                    "justify-center rounded-xl border text-center",
                    isActive
                      ? "border-primary/40 bg-primary/15 text-primary hover:bg-primary/20"
                      : "border-border text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                  )
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="rounded-2xl border bg-card/85 p-4 shadow-xl shadow-primary/5 backdrop-blur-sm md:p-6">
          {loading ? <LoadingSpinner text="Cargando información..." /> : children}
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
