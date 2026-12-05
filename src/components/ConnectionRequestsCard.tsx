import { Link } from "react-router-dom";
import { Check, Clock3, UserPlus, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePendingRequests, useRespondToConnection } from "@/hooks/useConnections";
import { useToast } from "@/hooks/use-toast";
import { connectionTypeLabels, type SelectableConnectionType } from "@/types";
import type { MockPendingRequest } from "@/lib/mockData";

function typeLabel(request: MockPendingRequest) {
  return connectionTypeLabels[request.type as SelectableConnectionType] || request.type;
}

export function ConnectionRequestsCard() {
  const { toast } = useToast();
  const { data } = usePendingRequests();
  const respond = useRespondToConnection();
  const received = data?.received ?? [];
  const sent = data?.sent ?? [];

  const handleResponse = (request: MockPendingRequest, action: "approve" | "decline") => {
    respond.mutate(
      { connectionId: request.id, action },
      {
        onSuccess: () => {
          toast({
            title: action === "approve" ? "החיבור אושר" : "הבקשה נדחתה",
            description: action === "approve" ? `פרטי הקשר של ${request.profile.full_name} נפתחו` : undefined,
          });
        },
        onError: (error) => {
          toast({ title: "הפעולה נכשלה", description: error.message, variant: "destructive" });
        },
      },
    );
  };

  return (
    <Card className="glass shadow-elevated animate-fade-in overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-xl">
          <UserPlus className="h-5 w-5 text-primary" />
          בקשות חיבור
        </CardTitle>
        <CardDescription>פרטי הקשר נפתחים לשני הצדדים לאחר אישור</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {received.length === 0 && sent.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">אין בקשות חיבור ממתינות</p>
        )}

        {received.length > 0 && (
          <section className="space-y-2" aria-labelledby="received-requests-title">
            <div className="flex items-center justify-between gap-2">
              <h3 id="received-requests-title" className="text-sm font-semibold">ממתינות לאישורך</h3>
              <Badge variant="secondary">{received.length}</Badge>
            </div>
            <div className="space-y-2">
              {received.slice(0, 5).map((request) => {
                const isResponding = respond.isPending && respond.variables?.connectionId === request.id;
                return (
                  <div key={request.id} className="rounded-xl border border-border/50 bg-background/50 p-3 space-y-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 shrink-0">
                        <AvatarImage src={request.profile.avatar_url || undefined} alt={request.profile.full_name} />
                        <AvatarFallback className="bg-primary/20 text-primary font-semibold">
                          {request.profile.full_name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-medium">{request.profile.full_name}</p>
                          <Badge variant="secondary" className="text-[10px]">{typeLabel(request)}</Badge>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {[request.profile.organization, request.profile.city].filter(Boolean).join(" • ")}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        size="sm"
                        className="bg-success text-success-foreground hover:bg-success/90"
                        onClick={() => handleResponse(request, "approve")}
                        disabled={isResponding}
                        aria-label={`אישור בקשת החיבור מ${request.profile.full_name}`}
                      >
                        <Check className="ml-1 h-4 w-4" />
                        אישור
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleResponse(request, "decline")}
                        disabled={isResponding}
                        aria-label={`דחיית בקשת החיבור מ${request.profile.full_name}`}
                      >
                        <X className="ml-1 h-4 w-4" />
                        דחייה
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
            {received.length > 5 && (
              <Link to="/network" className="inline-block text-sm font-medium text-primary hover:underline">
                הצג הכל ({received.length})
              </Link>
            )}
          </section>
        )}

        {sent.length > 0 && (
          <section className="space-y-2" aria-labelledby="sent-requests-title">
            <h3 id="sent-requests-title" className="text-sm font-semibold">ממתינות לאישור הצד השני</h3>
            <div className="space-y-1.5">
              {sent.slice(0, 3).map((request) => (
                <div key={request.id} className="flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-2 opacity-75">
                  <Avatar className="h-7 w-7 shrink-0">
                    <AvatarFallback className="bg-primary/10 text-xs text-primary">
                      {request.profile.full_name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <p className="min-w-0 flex-1 truncate text-sm">{request.profile.full_name}</p>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock3 className="h-3 w-3" />
                    ממתין לאישור
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </CardContent>
    </Card>
  );
}
