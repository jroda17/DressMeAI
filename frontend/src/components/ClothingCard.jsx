import { getImageUrl } from "../api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const WARMTH_OPTIONS = [
  { value: "liviana", label: "Liviana" },
  { value: "media", label: "Media" },
  { value: "pesada", label: "Pesada" },
];

function ClothingCard({ item, onDelete, onWarmthChange, compact = false }) {
  return (
    <Card className="flex flex-col overflow-hidden border-border/80 bg-card/85 transition hover:border-primary/40">
      <img
        src={getImageUrl(item.filename)}
        alt={item.description || item.type}
        className={`w-full object-cover ${compact ? "h-32" : "h-44"}`}
      />

      <CardHeader className="pb-2">
        <CardTitle className="text-base capitalize">
          {item.type} · {item.color}
        </CardTitle>
        <CardDescription>
          Peso térmico:{" "}
          <span className="font-medium capitalize text-foreground">
            {item.warmth || "media"}
          </span>
        </CardDescription>
        <CardDescription>{item.description}</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="flex flex-wrap gap-1">
          {(item.style_tags || []).map((tag) => (
            <Badge key={`${item.id}-${tag}`} variant="secondary" className="capitalize">
              {tag}
            </Badge>
          ))}
        </div>

        {onDelete ? (
          <div className="mt-auto flex flex-col gap-2">
            {onWarmthChange && !compact ? (
              <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                Ajustar peso térmico
                <Select
                  value={item.warmth || "media"}
                  onValueChange={(value) => onWarmthChange(item.id, value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {WARMTH_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </label>
            ) : null}
            <Button type="button" variant="destructive" onClick={() => onDelete(item.id)}>
              Eliminar
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default ClothingCard;
