import { Spinner } from "@/components/ui/spinner";

function LoadingSpinner({ text }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-xl border bg-card/70 text-center">
      <Spinner className="size-8 text-primary" />
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

export default LoadingSpinner;
