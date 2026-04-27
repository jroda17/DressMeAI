import { NavLink } from "react-router-dom";
import LoadingSpinner from "./LoadingSpinner";

const tabs = [
  { to: "/", label: "Dashboard" },
  { to: "/closet", label: "Mi Closet" },
  { to: "/outfit", label: "Generar Outfit" },
  { to: "/style", label: "Mi Estilo" },
];

function AppLayout({ children, loading }) {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6">
        <header className="rounded-2xl border border-white/10 bg-[#141414] p-4">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-xl font-semibold tracking-tight text-white md:text-2xl">
              DressMeAI
            </h1>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-300">
              Dark Mode
            </span>
          </div>

          <nav className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-center text-sm font-medium transition ${
                    isActive
                      ? "bg-white text-black"
                      : "bg-[#1a1a1a] text-gray-300 hover:bg-[#242424]"
                  }`
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="rounded-2xl border border-white/10 bg-[#111111] p-4 md:p-6">
          {loading ? <LoadingSpinner text="Cargando información..." /> : children}
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
