import { Link } from "react-router-dom";

function StatCard({ title, value, subtitle }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
      <p className="text-xs uppercase tracking-wide text-gray-400">{title}</p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
      {subtitle ? <p className="mt-1 text-sm text-gray-400">{subtitle}</p> : null}
    </div>
  );
}

function DashboardPage({ data }) {
  const hasLastOutfit = Boolean(data.lastOutfit);

  return (
    <section className="space-y-6">
      <header>
        <h2 className="text-lg font-semibold text-white">Dashboard</h2>
        <p className="text-sm text-gray-400">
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

      <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
        <h3 className="text-sm font-semibold text-white">Accesos rápidos</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            to="/closet"
            className="rounded-lg border border-white/10 bg-[#111111] px-3 py-2 text-sm text-gray-200 transition hover:border-white/30"
          >
            Ir a Mi Closet
          </Link>
          <Link
            to="/outfit"
            className="rounded-lg border border-white/10 bg-[#111111] px-3 py-2 text-sm text-gray-200 transition hover:border-white/30"
          >
            Ir a Generar Outfit
          </Link>
          <Link
            to="/style"
            className="rounded-lg border border-white/10 bg-[#111111] px-3 py-2 text-sm text-gray-200 transition hover:border-white/30"
          >
            Ir a Mi Estilo
          </Link>
        </div>
      </div>

      {hasLastOutfit ? (
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
          <h3 className="mb-2 text-sm font-semibold text-white">Última explicación</h3>
          <p className="text-sm text-gray-300">{data.lastOutfit.explanation}</p>
        </div>
      ) : null}
    </section>
  );
}

export default DashboardPage;
