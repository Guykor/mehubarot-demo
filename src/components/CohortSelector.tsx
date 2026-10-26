import { useEffect } from "react";
import { useUserCohorts } from "@/hooks/useCohorts";
import { useSelectedCohort } from "@/hooks/useSelectedCohort";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "lucide-react";
import { DEFAULT_COHORT_ID } from "@/lib/mockData";

export function CohortSelector() {
  const { data: userCohorts, isLoading } = useUserCohorts();
  const { selectedCohortId, setSelectedCohortId } = useSelectedCohort();

  // Auto-select initial cohort if nothing is selected
  useEffect(() => {
    if (!selectedCohortId && userCohorts && userCohorts.length > 0) {
      const initialCohort = userCohorts.find(c => c.id === DEFAULT_COHORT_ID) || userCohorts.find(c => c.is_initial);
      if (initialCohort) {
        setSelectedCohortId(initialCohort.id);
      } else {
        setSelectedCohortId(userCohorts[0].id);
      }
    }
  }, [userCohorts, selectedCohortId, setSelectedCohortId]);

  // Validate selected cohort is still in user's cohorts
  useEffect(() => {
    if (selectedCohortId && userCohorts && userCohorts.length > 0) {
      const isValidSelection = userCohorts.some(c => c.id === selectedCohortId);
      if (!isValidSelection) {
        const initialCohort = userCohorts.find(c => c.id === DEFAULT_COHORT_ID) || userCohorts.find(c => c.is_initial);
        setSelectedCohortId(initialCohort?.id || userCohorts[0].id);
      }
    }
  }, [selectedCohortId, userCohorts, setSelectedCohortId]);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Calendar className="h-4 w-4" />
        <span>טוען...</span>
      </div>
    );
  }

  if (!userCohorts || userCohorts.length === 0) {
    return null;
  }

  const selectedCohort = userCohorts.find(c => c.id === selectedCohortId);

  return (
    <Select value={selectedCohortId || undefined} onValueChange={setSelectedCohortId} dir="rtl">
      <SelectTrigger className="w-full bg-background border-border/50">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <SelectValue placeholder="בחר מחזור">
            <span className="truncate">{selectedCohort?.name}</span>
          </SelectValue>
        </div>
      </SelectTrigger>
      <SelectContent align="end" className="bg-background z-50">
        {userCohorts.map((cohort) => (
          <SelectItem key={cohort.id} value={cohort.id}>
            <div className="flex items-center gap-2">
              <span>{cohort.name}</span>
              {cohort.is_initial && (
                <span className="text-xs text-muted-foreground">(מחזור ראשוני)</span>
              )}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
