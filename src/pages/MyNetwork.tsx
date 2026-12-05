import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserPlus, MapPin, Briefcase } from "lucide-react";
import { AddConnectionSheet } from "@/components/AddConnectionSheet";
import { ConnectionRequestsCard } from "@/components/ConnectionRequestsCard";
import { NetworkGraph } from "@/components/NetworkGraph";
import { useMyConnections, ConnectionWithProfile, useIsAdmin, useConnectedProfileIds } from "@/hooks/useConnections";
import { useCurrentProfile, useFullProfile } from "@/hooks/useProfile";
import { useMemo, useState } from "react";
import { ConnectionType, connectionTypeLabels, occupationLabels, OccupationField } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ConnectionDialog, ConnectionData, connectionTypeColors } from "@/components/ConnectionDialog";
import { useSelectedCohort } from "@/hooks/useSelectedCohort";
import { useProfilesInCohort, useConnectionsInCohort } from "@/hooks/useCohorts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from "@/components/ui/dialog";
import { ProfileCard } from "@/components/ProfileCard";
import { Skeleton } from "@/components/ui/skeleton";

interface ProfileDialogProps {
  profile: any | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdmin: boolean;
  currentProfileId: string | undefined;
  onAddConnectionClick: () => void;
}

function ProfileDialog({ profile, open, onOpenChange, isAdmin, currentProfileId, onAddConnectionClick }: ProfileDialogProps) {
  const { data: connectedProfileIds = [] } = useConnectedProfileIds();
  
  const isOwnProfile = profile?.id === currentProfileId;
  const isConnected = isOwnProfile || connectedProfileIds.includes(profile?.id);
  const showContactInfo = isAdmin || isConnected;

  const { data: fullProfile, isLoading } = useFullProfile(
    profile?.id,
    showContactInfo && !!profile?.id
  );

  if (!profile) return null;

  const displayProfile = showContactInfo && fullProfile ? { ...profile, ...fullProfile } : profile;
  const connectionStatus = isOwnProfile ? "self" : isConnected ? "connected" : "not_connected";
  const showAddButton = !isConnected && !isOwnProfile;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="sr-only">פרטי משתתף</div>
        </DialogHeader>
        
        {isLoading && showContactInfo ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <ProfileCard 
            profile={displayProfile} 
            variant="dialog" 
            showContactInfo={showContactInfo}
            connectionStatus={connectionStatus}
            actionButton={showAddButton ? (
              <Button onClick={onAddConnectionClick} className="w-full gradient-primary text-primary-foreground">
                <UserPlus className="h-4 w-4 ml-2" />
                שליחת בקשת חיבור
              </Button>
            ) : undefined}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface PersonPreviewProps {
  connection: ConnectionWithProfile;
  currentProfile: any;
  onConnectionClick: (connection: ConnectionData) => void;
}

function PersonPreview({ connection, currentProfile, onConnectionClick }: PersonPreviewProps) {
  const profile = connection.profile;
  if (!profile) return null;

  const initials = profile.full_name
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2);

  // Build the connection data for the dialog
  const connectionData: ConnectionData = {
    id: connection.id,
    fromProfile: connection.from_user_id === currentProfile?.id ? currentProfile : profile,
    toProfile: connection.to_user_id === currentProfile?.id ? currentProfile : profile,
    type: connection.type as ConnectionType,
    notes: connection.notes,
    created_at: connection.created_at,
    updated_at: connection.updated_at,
    status: connection.status,
    responded_at: connection.responded_at,
    notes_author_id: connection.notes_author_id,
  };

  return (
    <button
      onClick={() => onConnectionClick(connectionData)}
      className="flex items-center gap-3 p-3 rounded-lg bg-background/50 hover:bg-background/80 transition-colors w-full text-right"
    >
      <Avatar className="h-10 w-10">
        <AvatarImage src={profile.avatar_url || undefined} alt={profile.full_name} />
        <AvatarFallback className="bg-primary/20 text-primary text-sm font-medium">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{profile.full_name}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {profile.occupation && (
            <span className="flex items-center gap-1">
              <Briefcase className="h-3 w-3" />
              {occupationLabels[profile.occupation as OccupationField] || profile.occupation}
            </span>
          )}
          {profile.city && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {profile.city}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

export default function MyNetwork() {
  const { selectedCohortId } = useSelectedCohort();
  const { data: allConnections = [], isLoading: connectionsLoading } = useMyConnections();
  const { data: currentProfile, isLoading: profileLoading } = useCurrentProfile();
  const { data: isAdmin = false } = useIsAdmin();
  const { data: cohortProfiles = [] } = useProfilesInCohort(selectedCohortId || undefined);
  const { data: cohortConnections = [] } = useConnectionsInCohort(selectedCohortId || undefined);

  const [selectedConnection, setSelectedConnection] = useState<ConnectionData | null>(null);
  const [connectionDialogOpen, setConnectionDialogOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<any | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [addConnectionOpen, setAddConnectionOpen] = useState(false);
  const [addConnectionTarget, setAddConnectionTarget] = useState<any | null>(null);

  const isLoading = connectionsLoading || profileLoading;

  // Create a set of profile IDs in the selected cohort for filtering
  const cohortProfileIds = useMemo(() => {
    return new Set(cohortProfiles.map(p => p.id));
  }, [cohortProfiles]);

  // Filter my connections to only show those where the other person is in the selected cohort
  const connections = useMemo(() => {
    if (!selectedCohortId) return allConnections;
    return allConnections.filter(conn => cohortProfileIds.has(conn.profile.id));
  }, [allConnections, selectedCohortId, cohortProfileIds]);

  const handleConnectionClick = (connection: ConnectionData) => {
    setSelectedConnection(connection);
    setConnectionDialogOpen(true);
  };

  const handleProfileClick = (profile: any) => {
    setSelectedProfile(profile);
    setProfileDialogOpen(true);
  };

  const handleAddConnectionFromProfile = () => {
    setAddConnectionTarget(selectedProfile);
    setProfileDialogOpen(false);
    setAddConnectionOpen(true);
  };

  // Group connections by type
  const approvedConnections = useMemo(
    () => connections.filter((connection) => connection.status === "approved"),
    [connections],
  );

  const connectionsByType = useMemo(() => {
    const grouped: Record<ConnectionType, ConnectionWithProfile[]> = {
      want_to_talk: [],
      talked_continue: [],
      collaborated: [],
      no_followup: [],
    };

    approvedConnections.forEach((conn) => {
      const type = conn.type as ConnectionType;
      if (grouped[type]) {
        grouped[type].push(conn);
      }
    });

    return grouped;
  }, [approvedConnections]);

  const connectionTypeOrder: ConnectionType[] = ["collaborated", "talked_continue", "want_to_talk", "no_followup"];

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 pb-20 md:pb-6">
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6 text-primary" />
              הרשת שלי
            </h1>
            <p className="mt-1 text-muted-foreground">{approvedConnections.length} חיבורים מאושרים</p>
          </div>
          <AddConnectionSheet
            trigger={
              <Button className="gradient-primary text-primary-foreground">
                <UserPlus className="h-4 w-4 ml-2" />
                בקשת חיבור חדשה
              </Button>
            }
          />
        </div>

        <ConnectionRequestsCard />

        {connections.length === 0 ? (
          <Card className="shadow-soft animate-fade-in">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-lg mb-2">עדיין אין חיבורים</h3>
              <p className="text-muted-foreground mb-4">התחל להתחבר לאנשים ולבנות את הרשת שלך</p>
              <AddConnectionSheet
                trigger={
                  <Button className="gradient-primary text-primary-foreground">
                    <UserPlus className="h-4 w-4 ml-2" />
                    שליחת בקשת חיבור ראשון
                  </Button>
                }
              />
            </CardContent>
          </Card>
        ) : (
          <>
            <NetworkGraph
              connections={connections}
              currentProfile={currentProfile || null}
              className="animate-fade-in"
              onProfileClick={handleProfileClick}
            />

            {/* Connections by Type */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  הקשרים שלי לפי סוג
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="multiple" defaultValue={["collaborated", "talked_continue"]} className="space-y-2">
                  {connectionTypeOrder.map((type) => {
                    const typeConnections = connectionsByType[type];
                    if (typeConnections.length === 0) return null;

                    return (
                      <AccordionItem key={type} value={type} className="border rounded-lg px-4">
                        <AccordionTrigger className="hover:no-underline py-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${connectionTypeColors[type]}`} />
                            <span className="font-medium">{connectionTypeLabels[type]}</span>
                            <Badge variant="secondary" className="text-xs">
                              {typeConnections.length}
                            </Badge>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 pt-2 pb-4">
                            {typeConnections.map((conn) => (
                              <PersonPreview
                                key={conn.id}
                                connection={conn}
                                currentProfile={currentProfile}
                                onConnectionClick={handleConnectionClick}
                              />
                            ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
              </CardContent>
            </Card>
          </>
        )}

        <ConnectionDialog
          connection={selectedConnection}
          open={connectionDialogOpen}
          onOpenChange={setConnectionDialogOpen}
          currentProfileId={currentProfile?.id}
          isAdmin={isAdmin}
        />

        <ProfileDialog
          profile={selectedProfile}
          open={profileDialogOpen}
          onOpenChange={setProfileDialogOpen}
          isAdmin={isAdmin}
          currentProfileId={currentProfile?.id}
          onAddConnectionClick={handleAddConnectionFromProfile}
        />

        <AddConnectionSheet
          open={addConnectionOpen}
          onOpenChange={setAddConnectionOpen}
          preSelectedProfileId={addConnectionTarget?.id}
        />
      </div>
    </Layout>
  );
}
