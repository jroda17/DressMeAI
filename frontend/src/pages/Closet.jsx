import { useRef, useState } from "react";
import { deleteClothing, updateClothingWarmth, uploadClothing } from "../api";
import ClothingCard from "../components/ClothingCard";
import LoadingSpinner from "../components/LoadingSpinner";

function ClosetPage({ clothes, onClothesRefresh }) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (file) => {
    if (!file) return;
    setError("");
    setIsUploading(true);
    try {
      await uploadClothing(file);
      await onClothesRefresh();
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (itemId) => {
    setError("");
    try {
      await deleteClothing(itemId);
      await onClothesRefresh();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const handleWarmthChange = async (itemId, warmth) => {
    setError("");
    try {
      await updateClothingWarmth(itemId, warmth);
      await onClothesRefresh();
    } catch (updateError) {
      setError(updateError.message);
    }
  };

  return (
    <section className="space-y-5">
      <header>
        <h2 className="text-lg font-semibold text-white">Mi Closet</h2>
        <p className="text-sm text-gray-400">
          Subí prendas y dejá que la IA las clasifique automáticamente.
        </p>
      </header>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          const droppedFile = event.dataTransfer.files?.[0];
          handleFile(droppedFile);
        }}
        className={`rounded-2xl border border-dashed p-6 text-center transition ${
          isDragging
            ? "border-white bg-white/5"
            : "border-white/20 bg-[#161616]"
        }`}
      >
        <p className="text-sm text-gray-300">
          Arrastrá y soltá una imagen acá o elegila manualmente.
        </p>
        <button
          type="button"
          className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-gray-200"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
        >
          Subir prenda
        </button>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
      </div>

      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      {isUploading ? (
        <LoadingSpinner text="Analizando prenda con IA..." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clothes.map((item) => (
            <ClothingCard
              key={item.id}
              item={item}
              onDelete={handleDelete}
              onWarmthChange={handleWarmthChange}
            />
          ))}
        </div>
      )}

      {!isUploading && clothes.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#161616] px-4 py-6 text-center text-sm text-gray-400">
          Todavía no hay prendas. Subí una imagen para empezar.
        </p>
      ) : null}
    </section>
  );
}

export default ClosetPage;
