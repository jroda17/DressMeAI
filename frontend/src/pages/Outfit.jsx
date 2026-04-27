import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { generateOutfit } from "../api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
    <ToggleGroup
      type="single"
      className="mt-2 w-full flex-wrap gap-2"
      onValueChange={(value) => {
        if (value) onSelect(value);
      }}
    >
      {items.map((item) => (
        <ToggleGroupItem
          key={item}
          value={item}
          variant="outline"
          className="h-8 rounded-full px-3 text-xs"
        >
          {item}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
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
    <section className="flex flex-col gap-6">
      <header>
        <h2 className="text-2xl">Generar Outfit</h2>
        <p className="text-sm text-muted-foreground">
          Indicá ocasión, clima y notas para que la IA elija la mejor combinación.
        </p>
      </header>

      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle className="text-lg">Parametros de recomendacion</CardTitle>
          <CardDescription>Completá estos datos para personalizar la propuesta.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="occasion">Ocasion</Label>
              <Input
                id="occasion"
                type="text"
                required
                value={form.occasion}
                onChange={(event) => setForm((prev) => ({ ...prev, occasion: event.target.value }))}
                placeholder="Ej: Salir a bailar"
              />
              <SuggestionPills
                items={OCCASION_SUGGESTIONS}
                onSelect={(value) => setForm((prev) => ({ ...prev, occasion: value }))}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="weather">Clima</Label>
              <Input
                id="weather"
                type="text"
                required
                value={form.weather}
                onChange={(event) => setForm((prev) => ({ ...prev, weather: event.target.value }))}
                placeholder="Ej: Hace frío"
              />
              <SuggestionPills
                items={WEATHER_SUGGESTIONS}
                onSelect={(value) => setForm((prev) => ({ ...prev, weather: value }))}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="extraNotes">Notas extra</Label>
              <Textarea
                id="extraNotes"
                value={form.extra_notes}
                onChange={(event) => setForm((prev) => ({ ...prev, extra_notes: event.target.value }))}
                placeholder="Opcional: preferencias puntuales para hoy..."
              />
            </div>

            <Button type="submit" disabled={isLoading} className="w-fit">
              <Sparkles data-icon="inline-start" />
              Generar outfit
            </Button>
          </form>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? <LoadingSpinner text="Armando tu outfit..." /> : null}

      {result && !isLoading ? (
        <Card className="bg-card/80">
          <CardHeader>
            <CardTitle className="text-lg">Resultado</CardTitle>
            <CardDescription>{result.explanation}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {selectedClothes.map((item) => (
                <ClothingCard key={`selected-${item.id}`} item={item} compact />
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-foreground">Tips de estilo</p>
              <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
                {result.styling_tips.map((tip) => (
                  <li key={tip}>- {tip}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}

export default OutfitPage;
