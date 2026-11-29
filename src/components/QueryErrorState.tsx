import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

interface QueryErrorStateProps {
  message: string;
  onRetry: () => void;
  title?: string;
  compact?: boolean;
}

/**
 * Reusable error state with retry action for failed data queries.
 */
export function QueryErrorState({
  title = "Ma'lumotlarni yuklashda xatolik",
  message,
  onRetry,
  compact = false,
}: QueryErrorStateProps) {
  return (
    <div
      className={cn(
        "text-center",
        compact ? "py-3 px-2 space-y-2" : "py-12 px-4 space-y-3"
      )}
      role="alert"
    >
      <div
        className={cn(
          "mx-auto flex items-center justify-center rounded-full bg-destructive/10 text-destructive",
          compact ? "h-9 w-9" : "h-11 w-11"
        )}
      >
        <AlertCircle className={cn(compact ? "h-4 w-4" : "h-5 w-5")} />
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
