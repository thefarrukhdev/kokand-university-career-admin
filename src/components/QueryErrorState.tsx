import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface QueryErrorStateProps {
  message: string;
  onRetry: () => void;
  title?: string;
}

/**
 * Reusable error state with retry action for failed data queries.
 */
export function QueryErrorState({
  title = "Ma'lumotlarni yuklashda xatolik",
  message,
  onRetry,
}: QueryErrorStateProps) {
  return (
    <div className="py-12 px-4 text-center space-y-3" role="alert">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertCircle className="h-5 w-5" />
      </div>
      <div className="space-y-1 max-w-md mx-auto">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{message}</p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="gap-1.5"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Qayta urinish</span>
      </Button>
    </div>
  );
}
