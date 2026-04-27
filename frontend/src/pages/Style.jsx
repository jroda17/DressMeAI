import { useEffect, useMemo, useState } from "react";
import { updateStyleProfile } from "../api";

const STYLE_OPTIONS = [
  "casual",
  "formal",
  "urbano",
  "deportivo",
  "elegante",
  "vintage",
  "streetwear",
];

const COLOR_OPTIONS = [
  "negro",
  "blanco",
  "gris",
  "azul",
  "verde",
  "rojo",
  "beige",
  "marrón",
];

const OCCASION_OPTIONS = [
  "salir a bailar",
  "trabajo",
  "cena",
  "casual",
  "deporte",
  "cumpleaños",
];

function CheckboxGroup({ options, selected, onToggle }) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {options.map((option) => (
        <label
          key={option}
          className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-[#111111] px-3 py-2 text-sm text-gray-300 transition hover:border-white/25"
        >
          <input
            type="checkbox"
            checked={selected.includes(option)}
            onChange={() => onToggle(option)}
            className="h-4 w-4 accent-white"
          />
          <span className="capitalize">{option}</span>
        </label>
      ))}
    </div>
  );
}

function StylePage({ styleProfile, onProfileUpdated }) {
  const [form, setForm] = useState(styleProfile);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setForm(styleProfile);
  }, [styleProfile]);

  const profilePreview = useMemo(() => form, [form]);

  const toggleInArray = (field, value) => {
    setForm((prev) => {
      const current = prev[field] || [];
      const exists = current.includes(value);
      return {
        ...prev,
        [field]: exists ? current.filter((item) => item !== value) : [...current, value],
      };
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setIsSaving(true);
    try {
      const updated = await updateStyleProfile({
        liked_styles: form.liked_styles,
        disliked_styles: form.disliked_styles,
        preferred_colors: form.preferred_colors,
        preferred_occasions: form.preferred_occasions,
        notes: form.notes || "",
      });
      onProfileUpdated(updated);
      setMessage("Perfil guardado correctamente.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="space-y-6">
      <header>
        <h2 className="text-lg font-semibold text-white">Mi Estilo</h2>
        <p className="text-sm text-gray-400">
          Configurá tus preferencias para obtener recomendaciones cada vez más precisas.
        </p>
      </header>

      <form onSubmit={handleSave} className="space-y-4 rounded-xl bg-[#181818] p-4">
        <div>
          <p className="text-sm text-gray-300">Estilos preferidos</p>
          <CheckboxGroup
            options={STYLE_OPTIONS}
            selected={form.liked_styles || []}
            onToggle={(value) => toggleInArray("liked_styles", value)}
          />
        </div>

        <div>
          <p className="text-sm text-gray-300">Estilos que evitás</p>
          <CheckboxGroup
            options={STYLE_OPTIONS}
            selected={form.disliked_styles || []}
            onToggle={(value) => toggleInArray("disliked_styles", value)}
          />
        </div>

        <div>
          <p className="text-sm text-gray-300">Colores favoritos</p>
          <CheckboxGroup
            options={COLOR_OPTIONS}
            selected={form.preferred_colors || []}
            onToggle={(value) => toggleInArray("preferred_colors", value)}
          />
        </div>

        <div>
          <p className="text-sm text-gray-300">Ocasiones frecuentes</p>
          <CheckboxGroup
            options={OCCASION_OPTIONS}
            selected={form.preferred_occasions || []}
            onToggle={(value) => toggleInArray("preferred_occasions", value)}
          />
        </div>

        <label className="block">
          <span className="text-sm text-gray-300">Notas</span>
          <textarea
            value={form.notes || ""}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, notes: event.target.value }))
            }
            placeholder="Me gusta mezclar... / Evito..."
            className="mt-1 min-h-24 w-full rounded-lg border border-white/15 bg-[#101010] px-3 py-2 text-sm text-white outline-none transition focus:border-white/40"
          />
        </label>

        <button
          type="submit"
          disabled={isSaving}
          className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Guardar perfil
        </button>
      </form>

      {message ? (
        <p className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-200">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <div className="rounded-xl border border-white/10 bg-[#151515] p-4">
        <h3 className="mb-2 text-sm font-semibold text-white">Perfil actual guardado</h3>
        <pre className="overflow-auto rounded-lg bg-[#101010] p-3 text-xs text-gray-300">
          {JSON.stringify(profilePreview, null, 2)}
        </pre>
      </div>
    </section>
  );
}

export default StylePage;
