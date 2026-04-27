import { useEffect, useMemo, useState } from "react";
import { updateStyleProfile } from "../api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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
          className="flex cursor-pointer items-center gap-2 rounded-lg border bg-background/60 px-3 py-2 text-sm text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
        >
          <input
            type="checkbox"
            checked={selected.includes(option)}
            onChange={() => onToggle(option)}
            className="size-4 accent-violet-500"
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
    <section className="flex flex-col gap-6">
      <header>
        <h2 className="text-2xl">Mi Estilo</h2>
        <p className="text-sm text-muted-foreground">
          Configurá tus preferencias para obtener recomendaciones cada vez más precisas.
        </p>
      </header>

      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle className="text-lg">Preferencias de estilo</CardTitle>
          <CardDescription>Tu perfil alimenta el motor de recomendaciones.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Estilos preferidos</p>
              <CheckboxGroup
                options={STYLE_OPTIONS}
                selected={form.liked_styles || []}
                onToggle={(value) => toggleInArray("liked_styles", value)}
              />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Estilos que evitás</p>
              <CheckboxGroup
                options={STYLE_OPTIONS}
                selected={form.disliked_styles || []}
                onToggle={(value) => toggleInArray("disliked_styles", value)}
              />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Colores favoritos</p>
              <CheckboxGroup
                options={COLOR_OPTIONS}
                selected={form.preferred_colors || []}
                onToggle={(value) => toggleInArray("preferred_colors", value)}
              />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Ocasiones frecuentes</p>
              <CheckboxGroup
                options={OCCASION_OPTIONS}
                selected={form.preferred_occasions || []}
                onToggle={(value) => toggleInArray("preferred_occasions", value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="notes">Notas</Label>
              <Textarea
                id="notes"
                value={form.notes || ""}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, notes: event.target.value }))
                }
                placeholder="Me gusta mezclar... / Evito..."
              />
            </div>

            <Button type="submit" disabled={isSaving} className="w-fit">
              Guardar perfil
            </Button>
          </form>
        </CardContent>
      </Card>

      {message ? (
        <Alert>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle className="text-base">Perfil actual guardado</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="overflow-auto rounded-lg border bg-background p-3 text-xs text-muted-foreground">
          {JSON.stringify(profilePreview, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </section>
  );
}

export default StylePage;
