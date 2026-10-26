import { useState, useMemo, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Search, UserPlus, Users, MessageCircle, ArrowLeft, AlertCircle } from "lucide-react";
import { occupationLabels, connectionTypeLabels, connectionTypeDescriptions } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useProfilesDirectory, useCurrentProfile } from "@/hooks/useProfile";
import { useMyConnections, useAddConnection, ConnectionType } from "@/hooks/useConnections";
import { useSelectedCohort } from "@/hooks/useSelectedCohort";
import { useProfilesInCohort } from "@/hooks/useCohorts";

interface AddConnectionSheetProps {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  preSelectedProfileId?: string;
}

export function AddConnectionSheet({ trigger, open, onOpenChange, preSelectedProfileId }: AddConnectionSheetProps) {
  const { toast } = useToast();
  const { data: profiles = [] } = useProfilesDirectory();
  const { data: currentProfile } = useCurrentProfile();
  const { data: connections = [] } = useMyConnections();
  const addConnection = useAddConnection();
  const { selectedCohortId } = useSelectedCohort();
  const { data: cohortProfiles = [] } = useProfilesInCohort(selectedCohortId || undefined);

  // Create a set of profile IDs in the selected cohort
  const cohortProfileIds = useMemo(() => {
    return new Set(cohortProfiles.map(p => p.id));
  }, [cohortProfiles]);

  // Check if a profile is in the selected cohort
  const isInSelectedCohort = (profileId: string) => {
    if (!selectedCohortId) return true; // No cohort selected, allow all
    return cohortProfileIds.has(profileId);
  };

  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [connectionType, setConnectionType] = useState<ConnectionType>("want_to_talk");
  const [notes, setNotes] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  // Handle pre-selected profile - skip straight to dialog
  useEffect(() => {
    if (open && preSelectedProfileId) {
      setSelectedUserId(preSelectedProfileId);
      setConnectionType("want_to_talk");
      setNotes("");
      setDialogOpen(true);
    }
  }, [open, preSelectedProfileId]);

  // Track connections by profile ID - distinguishing between "I created" and "they created to me"
  const connectionMap = useMemo(() => {
    const map = new Map<string, { iCreated: boolean; theyCreated: boolean; theirType?: ConnectionType }>();
    connections.forEach((c) => {
      const otherProfileId = c.profile.id;
      const existing = map.get(otherProfileId) || { iCreated: false, theyCreated: false };
      
      // Check if I created this connection or they did
      if (c.from_user_id === currentProfile?.id) {
        existing.iCreated = true;
      } else {
        existing.theyCreated = true;
        existing.theirType = c.type;
      }
      map.set(otherProfileId, existing);
    });
    return map;
  }, [connections, currentProfile?.id]);

  const connectedUserIds = useMemo(() => {
    return new Set(connections.map((c) => c.profile.id));
  }, [connections]);

  const filteredUsers = useMemo(() => {
    return profiles.filter((profile) => {
      if (currentProfile && profile.id === currentProfile.id) return false;
      // Filter by cohort membership if a cohort is selected
      if (selectedCohortId && !cohortProfileIds.has(profile.id)) return false;
      const searchLower = search.toLowerCase();
      return (
        profile.full_name.toLowerCase().includes(searchLower) ||
        profile.city?.toLowerCase().includes(searchLower) ||
        (profile.occupation &&
          occupationLabels[profile.occupation as keyof typeof occupationLabels]
            ?.toLowerCase()
            .includes(searchLower))
      );
    });
  }, [profiles, currentProfile, search, selectedCohortId, cohortProfileIds]);

  // Check if I already created a connection to this user
  const hasMyConnectionTo = (userId: string) => {
    return connectionMap.get(userId)?.iCreated || false;
  };

  // Check if they already created a connection to me (reverse connection)
  const hasTheirConnectionToMe = (userId: string) => {
    const conn = connectionMap.get(userId);
    return conn?.theyCreated ? { exists: true, type: conn.theirType } : { exists: false };
  };

  const isAlreadyConnected = (userId: string) => {
    return connectedUserIds.has(userId);
  };

  const resetState = () => {
    setDialogOpen(false);
    setSelectedUserId(null);
    setConnectionType("want_to_talk");
    setNotes("");
  };

  const handleAddConnection = async () => {
    if (!selectedUserId) return;

    try {
      await addConnection.mutateAsync({
        toUserId: selectedUserId,
        type: connectionType,
        notes: notes.trim() || undefined,
      });
      const user = profiles.find((u) => u.id === selectedUserId);
      toast({
        title: "חיבור נוסף בהצלחה!",
        description: `נוסף חיבור עם ${user?.full_name}`,
      });
      resetState();
      onOpenChange?.(false);
    } catch (error) {
      toast({
        title: "שגיאה",
        description: "לא ניתן להוסיף את החיבור",
        variant: "destructive",
      });
    }
  };

  const openConnectionDialog = (userId: string) => {
    setSelectedUserId(userId);
    setConnectionType("want_to_talk");
    setNotes("");
    setDialogOpen(true);
  };

  const handleDialogClose = (isOpen: boolean) => {
    setDialogOpen(isOpen);
    if (!isOpen && preSelectedProfileId) {
      // If pre-selected and dialog closes, close everything
      onOpenChange?.(false);
      resetState();
    }
  };

  const selectedUserName = profiles.find((u) => u.id === selectedUserId)?.full_name;
  const reverseConn = selectedUserId ? hasTheirConnectionToMe(selectedUserId) : { exists: false };
  const selectedUserInCohort = selectedUserId ? isInSelectedCohort(selectedUserId) : true;

  const connectionDialog = (
    <Dialog open={dialogOpen} onOpenChange={handleDialogClose}>
      <DialogContent dir="rtl" className="text-right">
        <DialogHeader className="text-right">
          <DialogTitle className="text-right">סוג החיבור</DialogTitle>
          <DialogDescription className="text-right">
            בחר את סוג הקשר עם {selectedUserName}
          </DialogDescription>
        </DialogHeader>
        
        {/* Show warning if user is not in selected cohort */}
        {selectedCohortId && !selectedUserInCohort && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-sm">
            <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
            <span className="text-amber-600 dark:text-amber-400">
              משתמש זה אינו חלק מהמחזור הנבחר. לא ניתן להוסיף חיבור.
            </span>
          </div>
        )}
        
        {/* Show message if they already connected to us */}
        {reverseConn.exists && reverseConn.type && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-sm">
            <span className="text-blue-600 dark:text-blue-400">
              💡 {selectedUserName} כבר יצר/ה איתך חיבור מסוג "{connectionTypeLabels[reverseConn.type]}". הוספת חיבור תיצור חיבור הדדי.
            </span>
          </div>
        )}
        <RadioGroup
          value={connectionType}
          onValueChange={(value) => setConnectionType(value as ConnectionType)}
          className="space-y-3 mt-4"
          dir="rtl"
        >
          {(["want_to_talk", "talked_continue", "collaborated"] as const).map((type) => (
            <div 
              key={type}
              className="flex items-center gap-3 rounded-lg border p-4 cursor-pointer hover:bg-muted/50"
            >
              <RadioGroupItem value={type} id={`sheet-${type}`} />
              <Label htmlFor={`sheet-${type}`} className="flex-1 cursor-pointer">
                <div className="flex items-center gap-2">
                  {type === "want_to_talk" && <MessageCircle className="h-4 w-4 text-accent" />}
                  {type === "talked_continue" && <Users className="h-4 w-4 text-primary" />}
                  {type === "collaborated" && <Users className="h-4 w-4 text-success" />}
                  <span className="font-medium">{connectionTypeLabels[type]}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{connectionTypeDescriptions[type]}</p>
              </Label>
            </div>
          ))}
        </RadioGroup>
        
        <div className="mt-4">
          <Label htmlFor="connection-notes">הערה (אופציונלי)</Label>
          <Textarea
            id="connection-notes"
            placeholder="הוסף הערה על החיבור הזה..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1000}
            className="mt-2"
            dir="rtl"
          />
          <p className="text-xs text-muted-foreground mt-1 text-right" dir="ltr">
            {notes.length}/1000
          </p>
        </div>

        <Button
          onClick={handleAddConnection}
          disabled={addConnection.isPending || (selectedCohortId && !selectedUserInCohort)}
          className="w-full mt-4 gradient-primary text-primary-foreground"
        >
          {addConnection.isPending ? "מוסיף..." : "הוספת חיבור"}
          <ArrowLeft className="mr-2 h-4 w-4" />
        </Button>
      </DialogContent>
    </Dialog>
  );

  // If pre-selected profile, only show dialog (skip sheet)
  if (preSelectedProfileId) {
    return connectionDialog;
  }

  const sheetContent = (
    <>
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-primary" />
          הוספת חיבור חדש
        </SheetTitle>
        <SheetDescription>חפש משתתפים והוסף אותם לרשת שלך</SheetDescription>
      </SheetHeader>

      <div className="mt-6 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="חפש לפי שם, עיר או תחום..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pr-10"
          />
        </div>

        {/* Users List */}
        <div className="space-y-2 max-h-[60vh] overflow-y-auto">
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <Users className="h-4 w-4" />
            {filteredUsers.length} משתתפים
          </p>
          {filteredUsers.map((profile) => (
            <div
              key={profile.id}
              className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
                  {profile.full_name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="font-medium truncate">{profile.full_name}</p>
                  <div className="flex flex-wrap items-center gap-1 mt-0.5">
                    {profile.occupation && (
                      <Badge variant="secondary" className="text-xs">
                        {occupationLabels[profile.occupation as keyof typeof occupationLabels]}
                      </Badge>
                    )}
                    {profile.city && (
                      <span className="text-xs text-muted-foreground">{profile.city}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="shrink-0 ml-2">
                {isAlreadyConnected(profile.id) ? (
                  <Badge variant="outline" className="text-success border-success">
                    מחוברים
                  </Badge>
                ) : (
                  <Button size="sm" onClick={() => openConnectionDialog(profile.id)}>
                    <UserPlus className="h-4 w-4 ml-1" />
                    חיבור
                  </Button>
                )}
              </div>
            </div>
          ))}
          {filteredUsers.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              לא נמצאו משתתפים מתאימים
            </div>
          )}
        </div>
      </div>

      {connectionDialog}
    </>
  );

  if (trigger) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent side="right" className="w-full sm:max-w-md">
          {sheetContent}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        {sheetContent}
      </SheetContent>
    </Sheet>
  );
}