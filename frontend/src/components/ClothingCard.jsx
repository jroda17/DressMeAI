import { getImageUrl } from "../api";

const WARMTH_OPTIONS = [
  { value: "liviana", label: "Liviana" },
  { value: "media", label: "Media" },
  { value: "pesada", label: "Pesada" },
];

function ClothingCard({ item, onDelete, onWarmthChange, compact = false }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#1a1a1a] transition hover:border-white/25">
      <img
        src={getImageUrl(item.filename)}
        alt={item.description || item.type}
        className={`w-full object-cover ${compact ? "h-32" : "h-44"}`}
      />

      <div className="flex flex-1 flex-col gap-3 p-3">
        <div>
          <p className="text-sm font-semibold capitalize text-white">
            {item.type} · {item.color}
          </p>
          <p className="mt-1 text-xs text-gray-300">
            Peso térmico:{" "}
            <span className="font-medium capitalize text-gray-100">
              {item.warmth || "media"}
            </span>
          </p>
          <p className="mt-1 text-xs text-gray-400">{item.description}</p>
        </div>

        <div className="flex flex-wrap gap-1">
          {(item.style_tags || []).map((tag) => (
            <span
              key={`${item.id}-${tag}`}
              className="rounded-full border border-white/10 bg-black/40 px-2 py-1 text-[11px] text-gray-300"
            >
              {tag}
            </span>
          ))}
        </div>

        {onDelete ? (
          <div className="mt-auto space-y-2">
            {onWarmthChange && !compact ? (
              <label className="block text-xs text-gray-300">
                Ajustar peso térmico
                <select
                  value={item.warmth || "media"}
                  onChange={(event) => onWarmthChange(item.id, event.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#101010] px-2 py-2 text-xs text-white outline-none transition focus:border-white/35"
                >
                  {WARMTH_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              className="w-full rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200 transition hover:bg-red-500/20"
            >
              Eliminar
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default ClothingCard;
