import { useDebug } from "@/hooks/useDebug";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Bug, Database, TestTube } from "lucide-react";

export function DebugToolbar() {
  const { isDebugMode, useMockData, setUseMockData } = useDebug();

  if (!isDebugMode) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-4 rounded-lg border border-amber-500/50 bg-amber-950/90 px-4 py-2 text-sm text-amber-100 shadow-lg backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <Bug className="h-4 w-4 text-amber-400" />
        <span className="font-medium">Debug Mode</span>
      </div>
      <div className="h-4 w-px bg-amber-500/30" />
      <div className="flex items-center gap-2">
        <Database className="h-4 w-4 text-amber-300" />
        <Label htmlFor="mock-toggle" className="cursor-pointer text-xs">
          Real Data
        </Label>
        <Switch
          id="mock-toggle"
          checked={useMockData}
          onCheckedChange={setUseMockData}
          className="data-[state=checked]:bg-amber-500"
        />
        <Label htmlFor="mock-toggle" className="cursor-pointer text-xs">
          <TestTube className="inline h-3 w-3 mr-1" />
          Mock Data
        </Label>
      </div>
    </div>
  );
}
