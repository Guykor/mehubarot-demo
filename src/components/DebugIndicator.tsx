import { Bug } from "lucide-react";
import { useDebug } from "@/hooks/useDebug";
import { Badge } from "@/components/ui/badge";

export function DebugIndicator() {
  const { isDebugMode } = useDebug();

  if (!isDebugMode) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Badge 
        variant="destructive" 
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold shadow-lg"
      >
        <Bug className="h-3.5 w-3.5" />
        DEBUG MODE
      </Badge>
    </div>
  );
}
