import { Link } from "react-router-dom";
import { ArrowRight, Shirt, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function StatCard({ title, value, subtitle }) {
  return (
    <Card className="border-border/80 bg-card/80">
      <CardHeader className="pb-2">
        <CardDescription className="text-[11px] tracking-[0.16em] uppercase">
          {title}
        </CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
      {subtitle ? <CardContent className="pt-0 text-sm text-muted-foreground">{subtitle}</CardContent> : null}
    </Card>
  );
}

function DashboardPage({ data }) {
  const hasLastOutfit = Boolean(data.lastOutfit);

  return (
    <section className="flex flex-col gap-6">
      <header>
        <h2 className="text-2xl text-foreground">Dashboard</h2>
        <p className="text-sm text-muted-foreground">
          Vista rápida de tu closet y recomendaciones recientes.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title="Cantidad de prendas"
          value={data.clothesCount}
          subtitle="Items analizados con IA"
        />
        <StatCard
          title="Último outfit"
          value={hasLastOutfit ? `${data.lastOutfit.selected_ids.length} prendas` : "Sin generar"}
          subtitle={
            hasLastOutfit
              ? data.lastOutfit.request?.occasion || "Generado recientemente"
              : "Creá tu primer outfit recomendado"
          }
        />
      </div>

      <Card className="border-border/80 bg-card/80">
        <CardHeader>
          <CardTitle className="text-base">Accesos rapidos</CardTitle>
          <CardDescription>Movete entre secciones clave en un click.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="secondary">
            <Link to="/closet">
              <Shirt data-icon="inline-start" />
              Ir a Mi Closet
            </Link>
          </Button>
          <Button asChild>
            <Link to="/outfit">
              <Sparkles data-icon="inline-start" />
              Ir a Generar Outfit
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/style">
              Mi Estilo
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {hasLastOutfit ? (
        <Card className="border-border/80 bg-card/80">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Ultima explicacion</CardTitle>
            <Badge variant="secondary" className="w-fit">
              Outfit reciente
            </Badge>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{data.lastOutfit.explanation}</p>
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}

export default DashboardPage;
