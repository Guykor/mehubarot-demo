import { Layout } from "@/components/Layout";
import { NetworkGraph } from "@/components/NetworkGraph";
import { useMyConnections, useAllConnections, useIsAdmin, useIsConnectedToProfile, useConnectedProfileIds } from "@/hooks/useConnections";
import { useCurrentProfile, useProfilesDirectory, useFullProfile } from "@/hooks/useProfile";
import { Network, Users, Link2, TrendingUp, Lightbulb, MapPin, UserPlus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMemo, useState } from "react";
import { ConnectionType, connectionTypeLabels } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProfileCard } from "@/components/ProfileCard";
import { AddConnectionSheet } from "@/components/AddConnectionSheet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from "@/components/ui/dialog";
import { ConnectionDialog, ConnectionData, connectionTypeColors } from "@/components/ConnectionDialog";
import { useSelectedCohort } from "@/hooks/useSelectedCohort";
import { useProfilesInCohort, useConnectionsInCohort } from "@/hooks/useCohorts";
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
  // Use the connected profile IDs directly for reliable connection check
  const { data: connectedProfileIds = [] } = useConnectedProfileIds();
  
  const isOwnProfile = profile?.id === currentProfileId;
  const isConnected = isOwnProfile || connectedProfileIds.includes(profile?.id);
  const showContactInfo = isAdmin || isConnected;

  // Fetch full profile when contact should be shown
  const { data: fullProfile, isLoading } = useFullProfile(
    profile?.id,
    open && showContactInfo
  );

  if (!profile) return null;

  const showAddButton = !isConnected && !isOwnProfile;
  const connectionStatus = isOwnProfile ? "self" : isConnected ? "connected" : "not_connected";

  // Merge full profile data when available
  const displayProfile = showContactInfo && fullProfile ? { ...profile, ...fullProfile } : profile;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="sr-only">פרופיל משתמש</div>
        </DialogHeader>
        {isLoading && showContactInfo ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : (
          <ProfileCard 
            profile={displayProfile} 
            variant="dialog" 
            showContactInfo={showContactInfo}
            connectionStatus={connectionStatus}
            actionButton={showAddButton ? (
              <Button 
                onClick={onAddConnectionClick}
                className="w-full gradient-primary text-primary-foreground"
              >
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

interface ConnectionPairPreviewProps {
  connection: ConnectionData;
  onConnectionClick: (connection: ConnectionData) => void;
}

function ConnectionPairPreview({ connection, onConnectionClick }: ConnectionPairPreviewProps) {
  const { fromProfile, toProfile } = connection;
  if (!fromProfile || !toProfile) return null;

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2);

  return (
    <button
      onClick={() => onConnectionClick(connection)}
      className={`flex items-center gap-1.5 md:gap-2 p-2 md:p-3 rounded-lg bg-background/50 hover:bg-background/80 transition-colors w-full cursor-pointer overflow-x-auto ${connection.status === "pending" ? "opacity-55" : ""}`}
    >
      <div className="flex items-center gap-1 shrink-0">
        <Avatar className="h-6 w-6 md:h-8 md:w-8">
          <AvatarImage src={fromProfile.avatar_url || undefined} alt={fromProfile.full_name} />
          <AvatarFallback className="bg-primary/20 text-primary text-[10px] md:text-xs font-medium">
            {getInitials(fromProfile.full_name)}
          </AvatarFallback>
        </Avatar>
        <span className="text-xs md:text-sm whitespace-nowrap">{fromProfile.full_name}</span>
      </div>
      {connection.status === "pending" && <Badge variant="secondary" className="shrink-0 text-[10px]">ממתין</Badge>}
      <Link2 className="h-3 w-3 md:h-4 md:w-4 text-muted-foreground shrink-0" />
      <div className="flex items-center gap-1 shrink-0">
        <Avatar className="h-6 w-6 md:h-8 md:w-8">
          <AvatarImage src={toProfile.avatar_url || undefined} alt={toProfile.full_name} />
          <AvatarFallback className="bg-primary/20 text-primary text-[10px] md:text-xs font-medium">
            {getInitials(toProfile.full_name)}
          </AvatarFallback>
        </Avatar>
        <span className="text-xs md:text-sm whitespace-nowrap">{toProfile.full_name}</span>
      </div>
    </button>
  );
}

export default function NetworkView() {
  const { selectedCohortId } = useSelectedCohort();
  const { data: myConnections = [], isLoading: myConnectionsLoading } = useMyConnections();
  const { data: allConnectionsRaw = [], isLoading: allConnectionsLoading } = useAllConnections();
  const { data: allProfilesRaw = [], isLoading: profilesLoading } = useProfilesDirectory();
  const { data: currentProfile, isLoading: profileLoading } = useCurrentProfile();
  const { data: isAdmin = false } = useIsAdmin();
  const { isConnectedToProfile } = useIsConnectedToProfile();
  const { data: cohortProfiles = [] } = useProfilesInCohort(selectedCohortId || undefined);
  const { data: cohortConnections = [] } = useConnectionsInCohort(selectedCohortId || undefined);

  // Create a set of profile IDs in the selected cohort for filtering
  const cohortProfileIds = useMemo(() => {
    return new Set(cohortProfiles.map(p => p.id));
  }, [cohortProfiles]);

  // Filter profiles and connections based on selected cohort
  const allProfiles = useMemo(() => {
    if (!selectedCohortId) return allProfilesRaw;
    return allProfilesRaw.filter(p => cohortProfileIds.has(p.id));
  }, [allProfilesRaw, selectedCohortId, cohortProfileIds]);

  // Enrich connections with profile data from directory (bypasses RLS via SECURITY DEFINER)
  const allConnectionsData = useMemo(() => {
    const profileLookup = new Map(allProfilesRaw.map(p => [p.id, p]));
    
    // Enrich connections with profile data
    const enrichedConnections = allConnectionsRaw.map((conn: any) => ({
      ...conn,
      fromProfile: profileLookup.get(conn.from_user_id),
      toProfile: profileLookup.get(conn.to_user_id),
    }));
    
    if (!selectedCohortId) return enrichedConnections;
    
    // Filter by cohort using IDs directly
    return enrichedConnections.filter((conn: any) => 
      cohortProfileIds.has(conn.from_user_id) && cohortProfileIds.has(conn.to_user_id)
    );
  }, [allConnectionsRaw, allProfilesRaw, selectedCohortId, cohortProfileIds]);

  const [selectedConnection, setSelectedConnection] = useState<ConnectionData | null>(null);
  const [connectionDialogOpen, setConnectionDialogOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<any | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [addConnectionOpen, setAddConnectionOpen] = useState(false);
  const [addConnectionProfileId, setAddConnectionProfileId] = useState<string | null>(null);

  const handleConnectionClick = (connection: ConnectionData) => {
    setSelectedConnection(connection);
    setConnectionDialogOpen(true);
  };

  const handleProfileClick = (profile: any) => {
    setSelectedProfile(profile);
    setProfileDialogOpen(true);
  };

  const handleAddConnectionFromProfile = () => {
    if (selectedProfile) {
      setAddConnectionProfileId(selectedProfile.id);
      setProfileDialogOpen(false);
      setAddConnectionOpen(true);
    }
  };

  const handleAddConnectionOpenChange = (open: boolean) => {
    setAddConnectionOpen(open);
    if (!open) {
      setAddConnectionProfileId(null);
    }
  };

  const isLoading = myConnectionsLoading || allConnectionsLoading || profilesLoading || profileLoading;

  // Group connections by type
  const connectionsByType = useMemo(() => {
    const grouped: Record<ConnectionType, ConnectionData[]> = {
      want_to_talk: [],
      talked_continue: [],
      collaborated: [],
      no_followup: [],
    };

    allConnectionsData.forEach((conn: any) => {
      const connectionData: ConnectionData = {
        id: conn.id,
        type: conn.type,
        fromProfile: conn.fromProfile,
        toProfile: conn.toProfile,
        notes: conn.notes,
        created_at: conn.created_at,
        updated_at: conn.updated_at,
        status: conn.status,
        responded_at: conn.responded_at,
        notes_author_id: conn.notes_author_id,
      };
      
      if (grouped[conn.type as ConnectionType]) {
        grouped[conn.type as ConnectionType].push(connectionData);
      }
    });

    return grouped;
  }, [allConnectionsData]);

  // Prepare all connections for the network graph
  const allConnectionsForGraph = useMemo(() => {
    return allConnectionsData.map((conn: any) => ({
      id: conn.id,
      from_user_id: conn.from_user_id,
      to_user_id: conn.to_user_id,
      type: conn.type,
      notes: conn.notes,
      created_at: conn.created_at,
      updated_at: conn.updated_at,
      status: conn.status,
      responded_at: conn.responded_at,
      notes_author_id: conn.notes_author_id,
      community_id: conn.community_id,
      profile: conn.toProfile,
      fromProfile: conn.fromProfile,
      toProfile: conn.toProfile,
    }));
  }, [allConnectionsData]);

  // Helper to find connection data for graph click
  const getConnectionData = (fromProfileId: string, toProfileId: string): ConnectionData | null => {
    const conn = allConnectionsData.find(
      (c: any) => (c.fromProfile?.id === fromProfileId && c.toProfile?.id === toProfileId) ||
                  (c.fromProfile?.id === toProfileId && c.toProfile?.id === fromProfileId)
    );
    if (!conn) return null;
    
    return {
      id: conn.id,
      type: conn.type,
      fromProfile: conn.fromProfile,
      toProfile: conn.toProfile,
      notes: conn.notes,
      created_at: conn.created_at,
      updated_at: conn.updated_at,
      status: conn.status,
      responded_at: conn.responded_at,
      notes_author_id: conn.notes_author_id,
    };
  };

  // Calculate insights based on all profiles and connections
  const insights = useMemo(() => {
    const totalProfiles = allProfiles.length;
    const totalConnections = allConnectionsData.filter((connection) => connection.status === "approved").length;
    const myConnectionsCount = myConnections.filter((connection) => connection.status === "approved").length;
    
    const uniqueCities = new Set(allProfiles.map(p => p.city).filter(Boolean)).size;

    return {
      totalProfiles,
      totalConnections,
      myConnectionsCount,
      uniqueCities,
    };
  }, [allProfiles, allConnectionsData, myConnections]);

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Layout>
    );
  }

  const connectionTypeOrder: ConnectionType[] = ["collaborated", "talked_continue", "want_to_talk", "no_followup"];

  return (
    <Layout>
      <div className="space-y-6 pb-20 md:pb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Network className="h-6 w-6 text-primary" />
          תצוגת רשת
        </h1>

        {/* Network Insights */}
        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="h-5 w-5 text-amber-500" />
              <h3 className="font-semibold">תובנות הרשת</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center p-3 rounded-lg bg-background/50">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-primary">
                  <Users className="h-5 w-5" />
                  {insights.totalProfiles}
                </div>
                <p className="text-xs text-muted-foreground mt-1">משתתפים ברשת</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-background/50">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-emerald-500">
                  <Link2 className="h-5 w-5" />
                  {insights.totalConnections}
                </div>
                <p className="text-xs text-muted-foreground mt-1">סה״כ קשרים</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-background/50">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-amber-500">
                  <TrendingUp className="h-5 w-5" />
                  {insights.myConnectionsCount}
                </div>
                <p className="text-xs text-muted-foreground mt-1">הקשרים שלי</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-background/50">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-accent">
                  <MapPin className="h-5 w-5" />
                  {insights.uniqueCities}
                </div>
                <p className="text-xs text-muted-foreground mt-1">ערים ברשת</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Network Graph */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Network className="h-5 w-5 text-primary" />
              גרף הרשת
            </CardTitle>
          </CardHeader>
          <CardContent>
            <NetworkGraph
              connections={allConnectionsForGraph}
              currentProfile={currentProfile || null}
              allProfiles={allProfiles}
              allConnections={allConnectionsForGraph}
              onProfileClick={handleProfileClick}
              onConnectionClick={(conn) => {
                const connectionData = getConnectionData(conn.fromProfile.id, conn.toProfile.id);
                if (connectionData) {
                  handleConnectionClick(connectionData);
                } else {
                  handleConnectionClick({
                    id: conn.id,
                    type: conn.type,
                    fromProfile: conn.fromProfile,
                    toProfile: conn.toProfile,
                    notes: conn.notes,
                    created_at: conn.created_at,
                    status: conn.status,
                    responded_at: conn.responded_at,
                    notes_author_id: conn.notes_author_id,
                  });
                }
              }}
              className="h-[400px] md:h-[500px]"
            />
          </CardContent>
        </Card>

        {/* All Connections by Type */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-primary" />
              כל הקשרים לפי סוג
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
                          <ConnectionPairPreview
                            key={conn.id}
                            connection={conn}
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

        {/* Connection Dialog */}
        <ConnectionDialog
          connection={selectedConnection}
          open={connectionDialogOpen}
          onOpenChange={setConnectionDialogOpen}
          currentProfileId={currentProfile?.id}
          isAdmin={isAdmin}
        />

        {/* Profile Dialog (for graph clicks) */}
        <ProfileDialog
          profile={selectedProfile}
          open={profileDialogOpen}
          onOpenChange={setProfileDialogOpen}
          isAdmin={isAdmin}
          currentProfileId={currentProfile?.id}
          onAddConnectionClick={handleAddConnectionFromProfile}
        />

        {/* Add Connection Sheet */}
        <AddConnectionSheet
          open={addConnectionOpen}
          onOpenChange={handleAddConnectionOpenChange}
          preSelectedProfileId={addConnectionProfileId || undefined}
        />
      </div>
    </Layout>
  );
}
