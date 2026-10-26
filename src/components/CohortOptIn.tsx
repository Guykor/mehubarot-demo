import { useUserCohorts, useAvailableCohorts, useJoinCohort, useLeaveCohort } from "@/hooks/useCohorts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Lock, LogIn, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { he } from "date-fns/locale";

export function CohortOptIn() {
  const { data: userCohorts, isLoading: loadingUserCohorts } = useUserCohorts();
  const { data: availableCohorts, isLoading: loadingAvailable } = useAvailableCohorts();
  const joinCohort = useJoinCohort();
  const leaveCohort = useLeaveCohort();
  const { toast } = useToast();

  const handleJoin = async (cohortId: string, cohortName: string) => {
    try {
      await joinCohort.mutateAsync(cohortId);
      toast({
        title: "הצטרפת למחזור",
        description: `הצטרפת בהצלחה למחזור "${cohortName}"`,
      });
    } catch (error) {
      toast({
        title: "שגיאה",
        description: "לא ניתן להצטרף למחזור",
        variant: "destructive",
      });
    }
  };

  const handleLeave = async (cohortId: string, cohortName: string) => {
    try {
      await leaveCohort.mutateAsync(cohortId);
      toast({
        title: "עזבת מחזור",
        description: `עזבת את המחזור "${cohortName}"`,
      });
    } catch (error) {
      toast({
        title: "שגיאה",
        description: "לא ניתן לעזוב את המחזור",
        variant: "destructive",
      });
    }
  };

  const formatDateRange = (startDate: string, endDate: string) => {
    const start = format(new Date(startDate), "d בMMMM", { locale: he });
    const end = format(new Date(endDate), "d בMMMM yyyy", { locale: he });
    return `${start} - ${end}`;
  };

  if (loadingUserCohorts || loadingAvailable) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            המחזורים שלי
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">טוען...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          המחזורים שלי
        </CardTitle>
        <CardDescription>
          נהל את המחזורים שאתה משתתף בהם
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current cohorts */}
        {userCohorts && userCohorts.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">מחזורים פעילים</h4>
            <div className="space-y-2">
              {userCohorts.map((cohort) => (
                <div
                  key={cohort.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/50 border border-border/50"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium truncate">{cohort.name}</span>
                        {cohort.is_initial && (
                          <Badge variant="secondary" className="text-xs flex-shrink-0">
                            <Lock className="h-3 w-3 ml-1" />
                            מחזור ראשוני
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDateRange(cohort.start_date, cohort.end_date)}
                      </p>
                    </div>
                  </div>
                  {!cohort.is_initial && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="self-end sm:self-auto flex-shrink-0"
                      onClick={() => handleLeave(cohort.id, cohort.name)}
                      disabled={leaveCohort.isPending}
                    >
                      <LogOut className="h-4 w-4 ml-1" />
                      עזוב
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Available cohorts */}
        {availableCohorts && availableCohorts.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">מחזורים עתידיים להצטרפות</h4>
            <div className="space-y-2">
              {availableCohorts.map((cohort) => (
                <div
                  key={cohort.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border border-dashed border-border"
                >
                  <div className="min-w-0">
                    <span className="font-medium truncate block">{cohort.name}</span>
                    <p className="text-xs text-muted-foreground">
                      {formatDateRange(cohort.start_date, cohort.end_date)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="self-end sm:self-auto flex-shrink-0"
                    onClick={() => handleJoin(cohort.id, cohort.name)}
                    disabled={joinCohort.isPending}
                  >
                    <LogIn className="h-4 w-4 ml-1" />
                    הצטרף
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {(!availableCohorts || availableCohorts.length === 0) && (
          <p className="text-sm text-muted-foreground text-center py-4">
            אין מחזורים נוספים להצטרפות כרגע
          </p>
        )}
      </CardContent>
    </Card>
  );
}
