import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Network, TrendingUp, Sparkles, UserPlus, Zap, X, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { occupationLabels } from "@/types";
import { useCurrentProfile } from "@/hooks/useProfile";
import { useMyConnections } from "@/hooks/useConnections";
import { AddConnectionSheet } from "@/components/AddConnectionSheet";
import { ConnectionRequestsCard } from "@/components/ConnectionRequestsCard";
import { ProfileViewDialog, useProfileDialog } from "@/components/ProfileViewDialog";
import { useSelectedCohort } from "@/hooks/useSelectedCohort";
import { useProfilesInCohort, useConnectionsInCohort } from "@/hooks/useCohorts";
import { useProfileTagsMap } from "@/hooks/useProfileTags";

const MIN_SUGGESTIONS = 5;

export default function Home() {
  const { selectedProfile, isOpen, openProfile, setIsOpen } = useProfileDialog();
  const { data: currentProfile } = useCurrentProfile();
  const { selectedCohortId } = useSelectedCohort();
  
  // Use cohort-filtered data
  const { data: profiles = [] } = useProfilesInCohort(selectedCohortId);
  const { data: cohortConnections = [] } = useConnectionsInCohort(selectedCohortId);
  const { data: myConnections = [] } = useMyConnections();
  const [addConnectionOpen, setAddConnectionOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  // Reset dismissed IDs when cohort changes
  useEffect(() => {
    setDismissedIds(new Set());
  }, [selectedCohortId]);

  // Filter my connections to only those in the current cohort
  const myConnectionsInCohort = useMemo(() => {
    const profileIdsInCohort = new Set(profiles.map(p => p.id));
    return myConnections.filter(c => c.status === "approved" && profileIdsInCohort.has(c.profile?.id));
  }, [myConnections, profiles]);

  const approvedCohortConnections = useMemo(
    () => cohortConnections.filter((connection) => connection.status === "approved"),
    [cohortConnections],
  );

  const stats = [
    {
      label: "משתתפים",
      value: profiles.length,
      icon: Users,
      gradient: "from-primary to-primary/70",
      shadow: "shadow-glow-primary",
    },
    {
      label: "חיבורים ברשת",
      value: approvedCohortConnections.length,
      icon: Network,
      gradient: "from-accent to-amber",
      shadow: "shadow-glow",
    },
    {
      label: "החיבורים שלי",
      value: myConnectionsInCohort.length,
      icon: TrendingUp,
      gradient: "from-sage to-primary",
      shadow: "shadow-soft",
    },
  ];

  // Tag map for all profiles in cohort (for overlap scoring)
  const profileIdsForTags = useMemo(
    () => profiles.map(p => p.id!).filter(Boolean),
    [profiles]
  );
  const { data: tagsMap } = useProfileTagsMap(profileIdsForTags);

  // Smart suggestions: city +3, occupation +2, second-order +1,
  // shared tag +2 (or +3 if it's a seed/canonical tag).
  const allScoredProfiles = useMemo(() => {
    if (!currentProfile) {
      return profiles.filter(p => p.id !== currentProfile?.id).map(p => ({ profile: p, score: 0 }));
    }

    // Get IDs of profiles I'm directly connected to
    const myConnectionIds = new Set(
      myConnectionsInCohort.map(c => c.profile?.id).filter(Boolean)
    );

    // Find second-order connections (friends of friends)
    const secondOrderConnectionIds = new Set<string>();
    myConnectionsInCohort.forEach(myConn => {
      approvedCohortConnections.forEach((conn: any) => {
        const otherId =
          conn.from_user_id === myConn.profile?.id ? conn.to_user_id :
          conn.to_user_id === myConn.profile?.id ? conn.from_user_id : null;

        if (otherId && otherId !== currentProfile.id && !myConnectionIds.has(otherId)) {
          secondOrderConnectionIds.add(otherId);
        }
      });
    });

    // My tags lookup
    const myTags = tagsMap?.get(currentProfile.id!) ?? [];
    const myTagSet = new Map<string, boolean>(); // tag -> is_seed
    for (const t of myTags) myTagSet.set(t.tag, t.is_seed);

    // Score and rank profiles
    return profiles
      .filter(p => p.id !== currentProfile.id && !myConnectionIds.has(p.id!))
      .map(profile => {
        let score = 0;

        if (profile.city && currentProfile.city && profile.city === currentProfile.city) score += 3;
        if (profile.occupation && currentProfile.occupation && profile.occupation === currentProfile.occupation) score += 2;
        if (profile.id && secondOrderConnectionIds.has(profile.id)) score += 1;

        // Tag overlap
        const theirTags = tagsMap?.get(profile.id!) ?? [];
        for (const t of theirTags) {
          if (myTagSet.has(t.tag)) {
            score += (t.is_seed || myTagSet.get(t.tag)) ? 3 : 2;
          }
        }

        return { profile, score };
      })
      .sort((a, b) => b.score - a.score);
  }, [profiles, currentProfile, myConnectionsInCohort, approvedCohortConnections, tagsMap]);

  // Track previously visible profile IDs for animation
  const prevVisibleIdsRef = useRef<Set<string>>(new Set());

  // Filter out dismissed profiles - cyclic behavior
  const suggestedProfiles = useMemo(() => {
    if (allScoredProfiles.length === 0) return [];
    
    // Filter out dismissed
    const filtered = allScoredProfiles.filter(item => !dismissedIds.has(item.profile.id!));
    
    // If all are dismissed, auto-reset by ignoring dismissedIds
    if (filtered.length === 0) {
      return allScoredProfiles.slice(0, MIN_SUGGESTIONS).map(item => item.profile);
    }
    
    return filtered.slice(0, MIN_SUGGESTIONS).map(item => item.profile);
  }, [allScoredProfiles, dismissedIds]);

  // Determine which profiles are new (for animation)
  const newProfileIds = useMemo(() => {
    const currentIds = new Set(suggestedProfiles.map(p => p.id));
    const newIds = new Set<string>();
    currentIds.forEach(id => {
      if (id && !prevVisibleIdsRef.current.has(id)) {
        newIds.add(id);
      }
    });
    return newIds;
  }, [suggestedProfiles]);

  // Update previous IDs after render
  useEffect(() => {
    prevVisibleIdsRef.current = new Set(suggestedProfiles.map(p => p.id).filter(Boolean) as string[]);
  }, [suggestedProfiles]);

  const dismissProfile = useCallback((profileId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissedIds(prev => {
      const newSet = new Set([...prev, profileId]);
      // If all profiles would be dismissed, reset to empty (cyclic)
      if (newSet.size >= allScoredProfiles.length) {
        return new Set();
      }
      return newSet;
    });
  }, [allScoredProfiles.length]);

  const resetDismissed = useCallback(() => {
    setDismissedIds(new Set());
  }, []);

  const canReset = dismissedIds.size > 0;

  return (
    <Layout>
      <div className="space-y-4 sm:space-y-6 pb-24 md:pb-8">
        {/* Welcome Section */}
        <div className="animate-fade-in space-y-2">
          <div className="flex items-center gap-2">
            <Zap className="h-6 w-6 text-accent animate-pulse-soft" />
            <h1 className="text-3xl font-bold">
              שלום{currentProfile ? `, ${currentProfile.full_name.split(" ")[0]}` : ""}! 
            </h1>
          </div>
          <p className="text-lg text-muted-foreground">מוכנים להתחיל להתחבר?</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-3 grid-cols-3">
          {stats.map((stat, index) => (
            <Card
              key={stat.label}
              className={`glass overflow-hidden animate-fade-in group hover:shadow-elevated transition-all duration-500`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardContent className="relative flex flex-col sm:flex-row items-center gap-2 sm:gap-3 p-3 sm:p-4">
                {/* Gradient background decoration */}
                <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-500`} />
                
                <div className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br ${stat.gradient} ${stat.shadow} transition-transform duration-300 group-hover:scale-110`}>
                  <stat.icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary-foreground" />
                </div>
                <div className="relative text-center sm:text-right">
                  <p className="text-xl sm:text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground font-medium">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <Card className="glass shadow-elevated animate-fade-in overflow-hidden" style={{ animationDelay: "300ms" }}>
          <CardHeader className="pb-3 p-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-4 w-4 text-accent" />
              מה תרצה לעשות?
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 grid-cols-2 p-4 pt-0">
            <AddConnectionSheet
              open={addConnectionOpen}
              onOpenChange={setAddConnectionOpen}
              trigger={
                <Button className="w-full h-auto py-3 sm:py-4 gradient-primary text-primary-foreground flex flex-col items-center gap-2 rounded-xl shadow-glow-primary hover:shadow-glow transition-all duration-300 hover:scale-[1.02]">
                  <UserPlus className="h-5 w-5 sm:h-6 sm:w-6" />
                  <span className="text-xs sm:text-sm font-semibold">שליחת בקשת חיבור</span>
                </Button>
              }
            />
            <Link to="/network">
              <Button variant="outline" className="w-full h-auto py-3 sm:py-4 flex flex-col items-center gap-2 rounded-xl border-2 border-border hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 hover:scale-[1.02]">
                <Network className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                <span className="text-xs sm:text-sm font-semibold">הרשת שלי</span>
              </Button>
            </Link>
          </CardContent>
        </Card>

        <ConnectionRequestsCard />

        {/* Suggested Connections */}
        <Card className="glass shadow-elevated animate-fade-in overflow-hidden" style={{ animationDelay: "400ms" }}>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-xl">אנשים שכדאי להכיר</CardTitle>
              <CardDescription>משתתפים שעשויים להתאים לך</CardDescription>
            </div>
            {canReset && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetDismissed}
                className="text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="h-4 w-4 ml-1" />
                רענן
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {suggestedProfiles.length === 0 ? (
                <div className="text-center py-8">
                  <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-muted mb-4">
                    <Users className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground mb-4">אין משתתפים נוספים</p>
                  {canReset && (
                    <Button variant="outline" size="sm" onClick={resetDismissed}>
                      <RefreshCw className="h-4 w-4 ml-1" />
                      הצג שוב
                    </Button>
                  )}
                </div>
              ) : (
                suggestedProfiles.map((profile) => {
                  const isNew = newProfileIds.has(profile.id!);
                  return (
                  <div
                    key={profile.id}
                    className={`group flex items-center gap-2.5 rounded-xl border border-border/40 px-3 py-2 transition-all duration-300 hover:bg-primary/5 hover:border-primary/30 hover:shadow-soft w-full ${isNew ? 'animate-slide-up-fade' : ''}`}
                  >
                    <button
                      onClick={() => openProfile(profile)}
                      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-primary-foreground font-bold text-xs shadow-sm transition-transform duration-300 group-hover:scale-105"
                    >
                      {profile.full_name?.charAt(0)}
                    </button>
                    <button
                      onClick={() => openProfile(profile)}
                      className="min-w-0 flex-1 text-right"
                    >
                      <div className="flex items-center gap-1.5">
                        <p className="font-medium text-sm truncate">{profile.full_name}</p>
                        {profile.occupation && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-medium">
                            {occupationLabels[profile.occupation as keyof typeof occupationLabels]}
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate leading-tight">
                        {[profile.organization, profile.city].filter(Boolean).join(' • ')}
                      </p>
                    </button>
                    <button
                      onClick={(e) => dismissProfile(profile.id!, e)}
                      className="p-1 text-muted-foreground/50 hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                      title="הסר מההמלצות"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        <ProfileViewDialog
          profile={selectedProfile}
          open={isOpen}
          onOpenChange={setIsOpen}
        />
      </div>
    </Layout>
  );
}