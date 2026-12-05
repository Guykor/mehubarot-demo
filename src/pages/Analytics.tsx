import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProfilesDirectory } from "@/hooks/useProfile";
import { useAllConnections } from "@/hooks/useConnections";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  BarChart3,
  Users,
  TrendingUp,
  MapPin,
  Briefcase,
  Link2,
  Network,
  Percent,
  Trophy,
  GitBranch,
  UserX,
} from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis } from "recharts";
import { connectionTypeLabels, occupationLabels, ConnectionType, OccupationField } from "@/types";
import { HebrewAxisTick } from "@/components/ui/HebrewAxisTick";
import { BipartiteOccupationGraph } from "@/components/BipartiteOccupationGraph";
import { useMemo } from "react";
import { useSelectedCohort } from "@/hooks/useSelectedCohort";
import { useProfilesInCohort, useConnectionsInCohort } from "@/hooks/useCohorts";

// Chart colors matching the warm teal/coral connections palette
const CHART_COLORS = [
  "hsl(175, 65%, 36%)", // primary teal
  "hsl(12, 76%, 61%)", // accent coral
  "hsl(158, 64%, 40%)", // sage/success
  "hsl(38, 92%, 55%)", // amber
  "hsl(200, 18%, 46%)", // slate
  "hsl(175, 55%, 48%)", // lighter teal
  "hsl(12, 70%, 70%)", // lighter coral
];

export default function Analytics() {
  const isMobile = useIsMobile();
  const { selectedCohortId } = useSelectedCohort();
  const { data: allProfilesRaw = [] } = useProfilesDirectory();
  const { data: allConnectionsRaw = [] } = useAllConnections();
  const { data: cohortProfiles = [] } = useProfilesInCohort(selectedCohortId || undefined);
  const { data: cohortConnections = [] } = useConnectionsInCohort(selectedCohortId || undefined);

  // Filter data based on selected cohort
  const cohortProfileIds = useMemo(() => new Set(cohortProfiles.map((p) => p.id)), [cohortProfiles]);

  const profiles = useMemo(() => {
    if (!selectedCohortId) return allProfilesRaw;
    return allProfilesRaw.filter((p) => cohortProfileIds.has(p.id));
  }, [allProfilesRaw, selectedCohortId, cohortProfileIds]);

  // Enrich connections with profile data from directory (bypasses RLS via SECURITY DEFINER)
  const connections = useMemo(() => {
    const profileLookup = new Map(allProfilesRaw.map((p) => [p.id, p]));

    // Enrich connections with profile data
    const enrichedConnections = allConnectionsRaw
      .filter((conn: any) => conn.status === "approved")
      .map((conn: any) => ({
        ...conn,
        fromProfile: profileLookup.get(conn.from_user_id),
        toProfile: profileLookup.get(conn.to_user_id),
      }));

    if (!selectedCohortId) return enrichedConnections;

    // Filter by cohort using IDs directly
    return enrichedConnections.filter(
      (conn) => cohortProfileIds.has(conn.from_user_id) && cohortProfileIds.has(conn.to_user_id),
    );
  }, [allConnectionsRaw, allProfilesRaw, selectedCohortId, cohortProfileIds]);

  // Connections by type - only count selectable types (exclude no_followup)
  const selectableTypes: ConnectionType[] = ["want_to_talk", "talked_continue", "collaborated"];
  const connectionsByType = connections.reduce(
    (acc, conn) => {
      const type = (conn.type || "want_to_talk") as ConnectionType;
      if (selectableTypes.includes(type)) {
        acc[type] = (acc[type] || 0) + 1;
      }
      return acc;
    },
    {} as Record<ConnectionType, number>,
  );

  const connectionTypeData = selectableTypes
    .filter((type) => connectionsByType[type] > 0)
    .map((type) => ({
      name: connectionTypeLabels[type as keyof typeof connectionTypeLabels],
      value: connectionsByType[type],
    }));

  // Profiles by occupation
  const profilesByOccupation = profiles.reduce(
    (acc, profile) => {
      const occupation = profile.occupation || "other";
      acc[occupation] = (acc[occupation] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const occupationData = Object.entries(profilesByOccupation)
    .map(([occupation, count]) => ({
      name: occupationLabels[occupation as OccupationField] || occupation,
      value: count,
    }))
    .sort((a, b) => b.value - a.value);

  // Profiles by city
  const profilesByCity = profiles.reduce(
    (acc, profile) => {
      const city = profile.city || "לא צוין";
      acc[city] = (acc[city] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const cityData = Object.entries(profilesByCity)
    .map(([city, count]) => ({
      name: city,
      value: count,
    }))
    .sort((a, b) => b.value - a.value);

  // Top 10 cities for bar chart
  const top10CityData = cityData.slice(0, 10);

  // Calculate connected components using Union-Find
  const { numComponents, connectivityLevel, degreeByProfile, top5Connected, isolatedCount } = useMemo(() => {
    const profileIds = profiles.map((p) => p.id);
    const n = profileIds.length;

    if (n === 0) {
      return { numComponents: 0, connectivityLevel: 0, degreeByProfile: {}, top5Connected: [], isolatedCount: 0 };
    }

    // Create index mapping
    const idToIndex = new Map<string, number>();
    profileIds.forEach((id, idx) => idToIndex.set(id, idx));

    // Union-Find data structure
    const parent = Array.from({ length: n }, (_, i) => i);
    const rank = Array(n).fill(0);

    const find = (x: number): number => {
      if (parent[x] !== x) {
        parent[x] = find(parent[x]);
      }
      return parent[x];
    };

    const union = (x: number, y: number) => {
      const px = find(x);
      const py = find(y);
      if (px === py) return;
      if (rank[px] < rank[py]) {
        parent[px] = py;
      } else if (rank[px] > rank[py]) {
        parent[py] = px;
      } else {
        parent[py] = px;
        rank[px]++;
      }
    };

    // Calculate degree for each profile and track connected profiles
    const degree: Record<string, number> = {};
    const connectedIndices = new Set<number>(); // Track profiles with at least 1 connection
    profileIds.forEach((id) => (degree[id] = 0));

    // Process connections
    connections.forEach((conn) => {
      const fromIdx = idToIndex.get(conn.from_user_id);
      const toIdx = idToIndex.get(conn.to_user_id);

      if (fromIdx !== undefined && toIdx !== undefined) {
        union(fromIdx, toIdx);
        connectedIndices.add(fromIdx);
        connectedIndices.add(toIdx);
      }

      // Count degree (connections can involve profiles not in the list)
      if (degree[conn.from_user_id] !== undefined) {
        degree[conn.from_user_id]++;
      }
      if (degree[conn.to_user_id] !== undefined) {
        degree[conn.to_user_id]++;
      }
    });

    // Count unique components - only for connected profiles (exclude isolated nodes)
    const roots = new Set<number>();
    for (const idx of connectedIndices) {
      roots.add(find(idx));
    }

    // Count isolated profiles (no connections)
    const isolated = n - connectedIndices.size;

    // Calculate connectivity level: edges / max possible edges
    // For undirected graph: max edges = n*(n-1)/2
    const maxEdges = (n * (n - 1)) / 2;
    const connectivity = maxEdges > 0 ? (connections.length / maxEdges) * 100 : 0;

    // Get top 5 connected profiles
    const sortedByDegree = profiles
      .map((p) => ({ ...p, degree: degree[p.id] || 0 }))
      .sort((a, b) => b.degree - a.degree)
      .slice(0, 5);

    return {
      numComponents: roots.size,
      connectivityLevel: connectivity,
      degreeByProfile: degree,
      top5Connected: sortedByDegree,
      isolatedCount: isolated,
    };
  }, [profiles, connections]);

  // Top cities donut
  const topCitiesDonut = cityData.slice(0, 5);

  const chartConfig = {
    value: { label: "כמות" },
    connections: { label: "חיבורים", color: "hsl(175, 65%, 36%)" },
    profiles: { label: "משתתפים", color: "hsl(12, 76%, 61%)" },
  };

  return (
    <Layout>
      <div className="space-y-4 md:space-y-6 pb-20 md:pb-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            סטטיסטיקות ותובנות
          </h1>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-4">
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
            <CardHeader className="pb-1 md:pb-2 p-3 md:p-6 relative">
              <CardTitle className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-medium text-muted-foreground">
                <Users className="h-3.5 w-3.5 md:h-4 md:w-4 text-primary" />
                משתתפים בקהילה
              </CardTitle>
            </CardHeader>
            <CardContent className="relative p-3 pt-0 md:p-6 md:pt-0">
              <p className="text-2xl md:text-3xl font-bold text-gradient">{profiles.length}</p>
              <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5 md:mt-1">פרופילים רשומים</p>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/10 to-transparent" />
            <CardHeader className="pb-1 md:pb-2 p-3 md:p-6 relative">
              <CardTitle className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-medium text-muted-foreground">
                <Link2 className="h-3.5 w-3.5 md:h-4 md:w-4 text-accent" />
                סה״כ חיבורים
              </CardTitle>
            </CardHeader>
            <CardContent className="relative p-3 pt-0 md:p-6 md:pt-0">
              <p className="text-2xl md:text-3xl font-bold text-gradient">{connections.length}</p>
              <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5 md:mt-1">חיבורים ברשת</p>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent" />
            <CardHeader className="pb-1 md:pb-2 p-3 md:p-6 relative">
              <CardTitle className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-medium text-muted-foreground">
                <Briefcase className="h-3.5 w-3.5 md:h-4 md:w-4 text-emerald-500" />
                תחומי עיסוק
              </CardTitle>
            </CardHeader>
            <CardContent className="relative p-3 pt-0 md:p-6 md:pt-0">
              <p className="text-2xl md:text-3xl font-bold">{Object.keys(profilesByOccupation).length}</p>
              <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5 md:mt-1">תחומים מגוונים</p>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent" />
            <CardHeader className="pb-1 md:pb-2 p-3 md:p-6 relative">
              <CardTitle className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-medium text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 md:h-4 md:w-4 text-amber-500" />
                ערים
              </CardTitle>
            </CardHeader>
            <CardContent className="relative p-3 pt-0 md:p-6 md:pt-0">
              <p className="text-2xl md:text-3xl font-bold">{Object.keys(profilesByCity).length}</p>
              <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5 md:mt-1">מיקומים שונים</p>
            </CardContent>
          </Card>
        </div>

        {/* Secondary Stats */}
        <div className="grid grid-cols-3 gap-2 md:gap-4">
          <Card className="glass">
            <CardContent className="flex items-center gap-2 md:gap-4 p-3 md:p-4">
              <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center">
                <Network className="h-5 w-5 md:h-6 md:w-6 text-white" />
              </div>
              <div>
                <p className="text-xl md:text-2xl font-bold">{numComponents}</p>
                <p className="text-[10px] md:text-xs text-muted-foreground">קהילות משנה</p>
              </div>
            </CardContent>
          </Card>
          <Card className="glass">
            <CardContent className="flex items-center gap-2 md:gap-4 p-3 md:p-4">
              <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl bg-gradient-to-br from-slate-400 to-slate-500 flex items-center justify-center">
                <UserX className="h-5 w-5 md:h-6 md:w-6 text-white" />
              </div>
              <div>
                <p className="text-xl md:text-2xl font-bold">{isolatedCount}</p>
                <p className="text-[10px] md:text-xs text-muted-foreground">ללא חיבורים</p>
              </div>
            </CardContent>
          </Card>
          <Card className="glass">
            <CardContent className="flex items-center gap-2 md:gap-4 p-3 md:p-4">
              <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
                <Percent className="h-5 w-5 md:h-6 md:w-6 text-white" />
              </div>
              <div>
                <p className="text-xl md:text-2xl font-bold">{connectivityLevel.toFixed(2)}%</p>
                <p className="text-[10px] md:text-xs text-muted-foreground">רמת קישוריות</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bipartite Occupation Graph */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5 text-primary" />
              חיבורים בין תחומי עיסוק
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BipartiteOccupationGraph height={340} connections={connections} />
          </CardContent>
        </Card>

        {/* Charts Row 1 */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Connections by Type - Bar Chart */}
          <Card className="min-w-0 w-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                חיבורים לפי סוג
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-hidden">
              {connectionTypeData.length > 0 ? (
                <ChartContainer
                  config={chartConfig}
                  className="h-[280px] w-full min-w-0 overflow-hidden justify-start [&_.recharts-responsive-container]:min-w-0 [&_.recharts-wrapper]:min-w-0"
                  dir="rtl"
                >
                  <BarChart
                    data={connectionTypeData}
                    layout="vertical"
                    margin={{ top: 8, bottom: 8, left: isMobile ? 8 : 16, right: isMobile ? 42 : 16 }}
                  >
                    <defs>
                      <linearGradient id="connGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="hsl(175, 65%, 36%)" />
                        <stop offset="100%" stopColor="hsl(158, 64%, 40%)" />
                      </linearGradient>
                    </defs>
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} domain={[0, "dataMax"]} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      orientation="right"
                      width={isMobile ? 55 : 90}
                      tick={(props) => (
                        <HebrewAxisTick {...props} textAnchor="end" xShift={-8} maxLength={isMobile ? 18 : 32} />
                      )}
                      tickMargin={12}
                      interval={0}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="value" fill="url(#connGradient)" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ChartContainer>
              ) : (
                <div className="flex h-[280px] items-center justify-center text-muted-foreground">
                  אין חיבורים עדיין
                </div>
              )}
            </CardContent>
          </Card>

          {/* Occupation Distribution - Bar Chart */}
          <Card className="min-w-0 w-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-accent" />
                התפלגות לפי תחום
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-hidden">
              {occupationData.length > 0 ? (
                <ChartContainer
                  config={chartConfig}
                  className="h-[280px] w-full min-w-0 overflow-hidden justify-start [&_.recharts-responsive-container]:min-w-0 [&_.recharts-wrapper]:min-w-0"
                  dir="rtl"
                >
                  <BarChart
                    data={occupationData}
                    layout="vertical"
                    margin={{ top: 8, bottom: 8, left: isMobile ? 8 : 16, right: isMobile ? 20 : 16 }}
                  >
                    <defs>
                      <linearGradient id="occGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="hsl(12, 76%, 61%)" />
                        <stop offset="100%" stopColor="hsl(38, 92%, 55%)" />
                      </linearGradient>
                    </defs>
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} domain={[0, "dataMax"]} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      orientation="right"
                      width={isMobile ? 55 : 90}
                      tick={(props) => (
                        <HebrewAxisTick {...props} textAnchor="end" xShift={-8} maxLength={isMobile ? 18 : 32} />
                      )}
                      tickMargin={12}
                      interval={0}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="value" fill="url(#occGradient)" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ChartContainer>
              ) : (
                <div className="flex h-[280px] items-center justify-center text-muted-foreground">אין נתונים</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Cities Distribution - Bar Chart (Top 10) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-amber-500" />
              פיזור גאוגרפי (טופ 10)
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-hidden">
            {top10CityData.length > 0 ? (
              <ChartContainer config={chartConfig} className="h-[350px] w-full overflow-hidden" dir="rtl">
                <BarChart
                  data={top10CityData}
                  layout="vertical"
                  margin={{ top: 8, bottom: 8, left: isMobile ? 8 : 16, right: isMobile ? 20 : 16 }}
                >
                  <defs>
                    <linearGradient id="cityGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="hsl(38, 92%, 55%)" />
                      <stop offset="100%" stopColor="hsl(12, 76%, 61%)" />
                    </linearGradient>
                  </defs>
                  <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} domain={[0, "dataMax"]} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    orientation="right"
                    width={isMobile ? 55 : 90}
                    tick={(props) => (
                      <HebrewAxisTick {...props} textAnchor="end" xShift={-8} maxLength={isMobile ? 16 : 40} />
                    )}
                    tickMargin={12}
                    interval={0}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="value" fill="url(#cityGradient)" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="flex h-[280px] items-center justify-center text-muted-foreground">אין נתונים</div>
            )}
          </CardContent>
        </Card>

        {/* Top Connected Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              טופ 5 המחוברים ביותר
            </CardTitle>
          </CardHeader>
          <CardContent>
            {top5Connected.length > 0 ? (
              <div className="space-y-3">
                {top5Connected.map((profile, index) => (
                  <div
                    key={profile.id}
                    className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div
                      className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                        index === 0
                          ? "bg-yellow-500 text-yellow-950"
                          : index === 1
                            ? "bg-gray-300 text-gray-700"
                            : index === 2
                              ? "bg-amber-600 text-amber-50"
                              : "bg-muted-foreground/20 text-muted-foreground"
                      }`}
                    >
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{profile.full_name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {profile.occupation
                          ? occupationLabels[profile.occupation as OccupationField] || profile.occupation
                          : "לא צוין"}
                      </p>
                    </div>
                    <div className="flex-shrink-0 text-left">
                      <p className="text-xl font-bold text-primary">{profile.degree}</p>
                      <p className="text-xs text-muted-foreground">חיבורים</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-muted-foreground">אין נתונים</div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
