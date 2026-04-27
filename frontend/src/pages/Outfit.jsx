import { useMemo, useState } from "react";
import { generateOutfit } from "../api";
import ClothingCard from "../components/ClothingCard";
import LoadingSpinner from "../components/LoadingSpinner";

const OCCASION_SUGGESTIONS = [
  "Salir a bailar",
  "Cena con amigos",
  "Cumpleaños",
  "Día casual",
  "Trabajo",
];

const WEATHER_SUGGESTIONS = ["Hace frío", "Hace calor", "Templado"];

function SuggestionPills({ items, onSelect }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onSelect(item)}
          className="rounded-full border border-white/15 bg-[#1d1d1d] px-3 py-1 text-xs text-gray-300 transition hover:border-white/30 hover:text-white"
        >
          {item}
        </button>
      ))}
    </div>
  );
}

function OutfitPage({ clothes, styleProfile, onOutfitGenerated }) {
  const [form, setForm] = useState({
    occasion: "",
    weather: "",
    extra_notes: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const selectedClothes = useMemo(() => {
    if (!result?.selected_ids) return [];
    const selectedSet = new Set(result.selected_ids);
    return clothes.filter((item) => selectedSet.has(item.id));
  }, [clothes, result]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const generated = await generateOutfit(form);
      setResult(generated);
      onOutfitGenerated({
        ...generated,
        createdAt: new Date().toISOString(),
        request: form,
        profileSnapshot: styleProfile,
      });
    } catch (generateError) {
      setError(generateError.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="space-y-6">
      <header>
        <h2 className="text-lg font-semibold text-white">Generar Outfit</h2>
        <p className="text-sm text-gray-400">
          Indicá ocasión, clima y notas para que la IA elija la mejor combinación.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl bg-[#181818] p-4">
        <label className="block">
          <span className="text-sm text-gray-300">Ocasión</span>
          <input
            type="text"
            required
            value={form.occasion}
            onChange={(event) => setForm((prev) => ({ ...prev, occasion: event.target.value }))}
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#101010] px-3 py-2 text-sm text-white outline-none transition focus:border-white/40"
            placeholder="Ej: Salir a bailar"
          />
          <SuggestionPills
            items={OCCASION_SUGGESTIONS}
            onSelect={(value) => setForm((prev) => ({ ...prev, occasion: value }))}
          />
        </label>

        <label className="block">
          <span className="text-sm text-gray-300">Clima</span>
          <input
            type="text"
            required
            value={form.weather}
            onChange={(event) => setForm((prev) => ({ ...prev, weather: event.target.value }))}
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#101010] px-3 py-2 text-sm text-white outline-none transition focus:border-white/40"
            placeholder="Ej: Hace frío"
          />
          <SuggestionPills
            items={WEATHER_SUGGESTIONS}
            onSelect={(value) => setForm((prev) => ({ ...prev, weather: value }))}
          />
        </label>

        <label className="block">
          <span className="text-sm text-gray-300">Notas extra</span>
          <textarea
            value={form.extra_notes}
            onChange={(event) => setForm((prev) => ({ ...prev, extra_notes: event.target.value }))}
            className="mt-1 min-h-24 w-full rounded-lg border border-white/15 bg-[#101010] px-3 py-2 text-sm text-white outline-none transition focus:border-white/40"
            placeholder="Opcional: preferencias puntuales para hoy..."
          />
        </label>

        <button
          type="submit"
          disabled={isLoading}
          className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Generar outfit
        </button>
      </form>

      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      {isLoading ? (
        <LoadingSpinner text="Armando tu outfit..." />
      ) : null}

      {result && !isLoading ? (
        <div className="space-y-4 rounded-xl bg-[#181818] p-4">
          <h3 className="text-base font-semibold text-white">Resultado</h3>
          <p className="text-sm text-gray-300">{result.explanation}</p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selectedClothes.map((item) => (
              <ClothingCard key={`selected-${item.id}`} item={item} compact />
            ))}
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-gray-200">Tips de estilo</p>
            <ul className="space-y-1 text-sm text-gray-300">
              {result.styling_tips.map((tip) => (
                <li key={tip}>- {tip}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default OutfitPage;
