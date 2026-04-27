import { useRef, useState } from "react";
import { CloudUpload, ImagePlus } from "lucide-react";
import { deleteClothing, updateClothingWarmth, uploadClothing } from "../api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <section className="flex flex-col gap-5">
      <header>
        <h2 className="text-2xl">Mi Closet</h2>
        <p className="text-sm text-muted-foreground">
          Subí prendas y dejá que la IA las clasifique automáticamente.
        </p>
      </header>

      <Card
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
        className={`border-dashed ${isDragging ? "border-primary/80 bg-primary/10" : "border-border/70 bg-card/70"}`}
      >
        <CardHeader className="items-center text-center">
          <CloudUpload className="size-7 text-primary" />
          <CardTitle className="text-lg">Subi una nueva prenda</CardTitle>
          <CardDescription>Arrastrá y soltá una imagen o elegila manualmente.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
            <ImagePlus data-icon="inline-start" />
            Subir prenda
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*"
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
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
        <Card className="border-dashed bg-card/60">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Todavía no hay prendas. Subí una imagen para empezar.
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}

export default ClosetPage;
