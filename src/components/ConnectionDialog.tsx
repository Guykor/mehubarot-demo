import { useState } from "react";
import { Pencil, X, Check, Briefcase, Trash2, UserPlus } from "lucide-react";
import { ConnectionType, connectionTypeLabels, SelectableConnectionType } from "@/types";
import { ProfileCard } from "@/components/ProfileCard";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useUpdateConnectionNotes, useUpdateConnectionType, useIsConnectedToProfile, useRemoveConnection, useConnectionNotes, type ConnectionStatus } from "@/hooks/useConnections";
import { useIsMobile } from "@/hooks/use-mobile";
import { AddConnectionSheet } from "@/components/AddConnectionSheet";
import { useFullProfile } from "@/hooks/useProfile";
import { Skeleton } from "@/components/ui/skeleton";

// Colors for connection types
export const connectionTypeColors: Record<ConnectionType, string> = {
  want_to_talk: "bg-amber-500",
  talked_continue: "bg-violet-500",
  collaborated: "bg-emerald-500",
  no_followup: "bg-gray-500",
};

export interface ConnectionData {
  id: string;
  fromProfile: any;
  toProfile: any;
  type: ConnectionType;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
  status?: ConnectionStatus;
  responded_at?: string | null;
  notes_author_id?: string | null;
}

export interface ConnectionDialogProps {
  connection: ConnectionData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentProfileId?: string;
  isAdmin?: boolean;
}

export function ConnectionDialog({ connection, open, onOpenChange, currentProfileId, isAdmin }: ConnectionDialogProps) {
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isEditingType, setIsEditingType] = useState(false);
  const [editedNotes, setEditedNotes] = useState("");
  const [editedType, setEditedType] = useState<ConnectionType>("want_to_talk");
  
  const [addConnectionOpen, setAddConnectionOpen] = useState(false);
  const [addConnectionProfileId, setAddConnectionProfileId] = useState<string | null>(null);
  const updateNotes = useUpdateConnectionNotes();
  const updateType = useUpdateConnectionType();
  const removeConnection = useRemoveConnection();
  const isMobile = useIsMobile();
  const { isConnectedToProfile, currentProfile } = useIsConnectedToProfile();

  // Check if current user is part of this connection (either side)
  const isFromUser = connection?.fromProfile?.id === currentProfileId;
  const isToUser = connection?.toProfile?.id === currentProfileId;
  const isPartOfConnection = isFromUser || isToUser;

  // Determine if contact info should be shown for each profile
  const showFromProfileContact = isAdmin || isConnectedToProfile(connection?.fromProfile?.id);
  const showToProfileContact = isAdmin || isConnectedToProfile(connection?.toProfile?.id);

  // Fetch full profiles with contact info when needed
  const { data: fullFromProfile, isLoading: fromLoading } = useFullProfile(
    connection?.fromProfile?.id,
    open && showFromProfileContact
  );
  const { data: fullToProfile, isLoading: toLoading } = useFullProfile(
    connection?.toProfile?.id,
    open && showToProfileContact
  );

  // Notes are author-only at the DB level — fetch via RPC only for the author (from_user) or admins.
  const canViewNotes = !!(isAdmin || (connection?.notes_author_id
    ? connection.notes_author_id === currentProfileId
    : isFromUser));
  const { data: fetchedNotes } = useConnectionNotes(connection?.id, !!(connection?.id && canViewNotes));

  if (!connection) return null;

  const { id, fromProfile: baseFromProfile, toProfile: baseToProfile, type, created_at, updated_at } = connection;
  const notes = canViewNotes ? (fetchedNotes ?? connection.notes ?? null) : null;

  // Merge full profile data when available
  const fromProfile = showFromProfileContact && fullFromProfile ? { ...baseFromProfile, ...fullFromProfile } : baseFromProfile;
  const toProfile = showToProfileContact && fullToProfile ? { ...baseToProfile, ...fullToProfile } : baseToProfile;

  // Both users in the connection can edit it
  const canEdit = isAdmin || isPartOfConnection;

  // Determine if we should show "Add Connection" button for each profile
  const canAddConnectionToFrom = fromProfile?.id !== currentProfile?.id && !isConnectedToProfile(fromProfile?.id);
  const canAddConnectionToTo = toProfile?.id !== currentProfile?.id && !isConnectedToProfile(toProfile?.id);

  const handleEditNotesClick = () => {
    setEditedNotes(notes || "");
    setIsEditingNotes(true);
  };

  const handleEditTypeClick = () => {
    setEditedType(type);
    setIsEditingType(true);
  };

  const handleCancelEditNotes = () => {
    setIsEditingNotes(false);
    setEditedNotes("");
  };

  const handleCancelEditType = () => {
    setIsEditingType(false);
  };

  const handleSaveNotes = async () => {
    try {
      await updateNotes.mutateAsync({
        connectionId: id,
        notes: editedNotes.trim() || null,
      });
      setIsEditingNotes(false);
      toast.success("ההערות עודכנו בהצלחה");
    } catch (error: any) {
      toast.error(error.message || "שגיאה בעדכון ההערות");
    }
  };

  const handleSaveType = async () => {
    try {
      await updateType.mutateAsync({
        connectionId: id,
        type: editedType,
      });
      setIsEditingType(false);
      toast.success("סוג החיבור עודכן בהצלחה");
    } catch (error: any) {
      toast.error(error.message || "שגיאה בעדכון סוג החיבור");
    }
  };

  const handleDelete = async () => {
    try {
      await removeConnection.mutateAsync(id);
      toast.success("החיבור נמחק בהצלחה");
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || "שגיאה במחיקת החיבור");
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString("he-IL", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleAddConnectionClick = (profileId: string) => {
    setAddConnectionProfileId(profileId);
    setAddConnectionOpen(true);
  };

  const handleAddConnectionOpenChange = (open: boolean) => {
    setAddConnectionOpen(open);
    if (!open) {
      setAddConnectionProfileId(null);
    }
  };

  const renderProfile = (profile: any, label: string, showContact: boolean, canAddConnection: boolean, isLoading: boolean) => {
    const isOwn = profile?.id === currentProfile?.id;
    const isConnected = isConnectedToProfile(profile?.id);
    const status = isOwn ? "self" : isConnected ? "connected" : "not_connected";

    return (
      <div>
        <p className="text-xs text-muted-foreground mb-2">{label}</p>
        {isLoading && showContact ? (
          <div className="space-y-2 p-3 border rounded-lg">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          </div>
        ) : (
          <ProfileCard 
            profile={profile} 
            variant="compact" 
            showContactInfo={showContact}
            connectionStatus={status as "connected" | "not_connected" | "self"}
            actionButton={canAddConnection ? (
              <Button 
                size="sm"
                variant="outline"
                onClick={() => handleAddConnectionClick(profile.id)}
                className="text-xs h-7 px-2"
              >
                <UserPlus className="h-3 w-3 ml-1" />
                שליחת בקשת חיבור
              </Button>
            ) : undefined}
          />
        )}
      </div>
    );
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setIsEditingNotes(false);
      setIsEditingType(false);
      setEditedNotes("");
    }
    onOpenChange(isOpen);
  };

  const content = (
    <>
      {/* Connection Metadata */}
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground border-b border-border pb-3">
        {created_at && (
          <div className="flex items-center gap-1">
            <span className="font-medium">תאריך יצירה:</span>
            <span>{formatDate(created_at)}</span>
          </div>
        )}
        {updated_at && (
          <div className="flex items-center gap-1">
            <span className="font-medium">עדכון אחרון:</span>
            <span>{formatDate(updated_at)}</span>
          </div>
        )}
      </div>

      {/* Connection Details — notes are private to the author (from_user) and admins */}
      {canViewNotes && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-400">
              <Briefcase className="h-4 w-4" />
              <span>הערות (פרטיות)</span>
            </div>
            {canViewNotes && (
              !isEditingNotes ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleEditNotesClick}
                  className="h-7 px-2 text-xs"
                >
                  <Pencil className="h-3 w-3 ml-1" />
                  עריכה
                </Button>
              ) : (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCancelEditNotes}
                    className="h-7 px-2 text-xs"
                    disabled={updateNotes.isPending}
                  >
                    <X className="h-3 w-3 ml-1" />
                    ביטול
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleSaveNotes}
                    className="h-7 px-2 text-xs"
                    disabled={updateNotes.isPending}
                  >
                    <Check className="h-3 w-3 ml-1" />
                    {updateNotes.isPending ? "שומר..." : "שמירה"}
                  </Button>
                </div>
              )
            )}
          </div>
          {isEditingNotes ? (
            <Textarea
              value={editedNotes}
              onChange={(e) => setEditedNotes(e.target.value)}
              placeholder="הוסף הערות על הקשר..."
              className="min-h-[80px] text-sm bg-background/50"
              maxLength={1000}
            />
          ) : (
            <p className="text-sm">{notes || "אין הערות"}</p>
          )}
        </div>
      )}

      {/* Both Profiles */}
      <div className="grid md:grid-cols-2 gap-4">
        {renderProfile(fromProfile, fromProfile?.full_name, showFromProfileContact, canAddConnectionToFrom, fromLoading)}
        {renderProfile(toProfile, toProfile?.full_name, showToProfileContact, canAddConnectionToTo, toLoading)}
      </div>

      {/* Delete Button */}
      {canEdit && (
        <div className="pt-2 border-t border-border">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="destructive"
                size="sm"
                className="w-full"
                disabled={removeConnection.isPending}
              >
                <Trash2 className="h-4 w-4 ml-2" />
                {removeConnection.isPending ? "מוחק..." : "מחיקת חיבור"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>האם למחוק את החיבור?</AlertDialogTitle>
                <AlertDialogDescription>
                  פעולה זו תמחק את החיבור בין {fromProfile?.full_name} ל-{toProfile?.full_name}. לא ניתן לבטל פעולה זו.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>ביטול</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  מחיקה
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
    </>
  );

  const titleContent = (
    <div className="flex items-center gap-3">
      <div className={`w-3 h-3 rounded-full ${connectionTypeColors[type]}`} />
      {connection.status === "pending" && <Badge variant="secondary">ממתין לאישור</Badge>}
      {isEditingType ? (
        <div className="flex items-center gap-2">
          <select
            value={editedType}
            onChange={(e) => setEditedType(e.target.value as ConnectionType)}
            className="text-sm rounded border border-border bg-background px-2 py-1"
          >
            {(Object.keys(connectionTypeLabels) as SelectableConnectionType[]).map((t) => (
              <option key={t} value={t}>{connectionTypeLabels[t]}</option>
            ))}
          </select>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCancelEditType}
            className="h-7 px-2 text-xs"
            disabled={updateType.isPending}
          >
            <X className="h-3 w-3" />
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleSaveType}
            className="h-7 px-2 text-xs"
            disabled={updateType.isPending}
          >
            <Check className="h-3 w-3" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          {connectionTypeLabels[type] || type}
          {canEdit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleEditTypeClick}
              className="h-6 px-1"
            >
              <Pencil className="h-3 w-3" />
            </Button>
          )}
        </div>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <>
        <Drawer open={open} onOpenChange={handleOpenChange}>
          <DrawerContent className="max-h-[90vh] px-4 pb-6">
            <DrawerHeader className="text-right">
              <DrawerTitle>{titleContent}</DrawerTitle>
            </DrawerHeader>
            <div className="overflow-y-auto space-y-4">
              {content}
            </div>
          </DrawerContent>
        </Drawer>
        <AddConnectionSheet
          open={addConnectionOpen}
          onOpenChange={handleAddConnectionOpenChange}
          preSelectedProfileId={addConnectionProfileId || undefined}
        />
      </>
    );
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{titleContent}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {content}
          </div>
        </DialogContent>
      </Dialog>
      <AddConnectionSheet
        open={addConnectionOpen}
        onOpenChange={handleAddConnectionOpenChange}
        preSelectedProfileId={addConnectionProfileId || undefined}
      />
    </>
  );
}
