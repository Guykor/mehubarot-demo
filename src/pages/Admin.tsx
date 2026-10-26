import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Database, Users, Link2, Home, User, Network, BarChart3, Settings, Loader2, TrendingUp, Bug } from "lucide-react";
import { mockProfiles, mockConnections } from "@/lib/mockData";
import { useProfiles } from "@/hooks/useProfile";
import { useDebug } from "@/hooks/useDebug";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { occupationLabels } from "@/types";
import { RoleManagement } from "@/components/RoleManagement";
import { IssueReportsManagement } from "@/components/IssueReportsManagement";
import { CohortManagement } from "@/components/CohortManagement";
import { UserManagement } from "@/components/UserManagement";
import { CommunityAssetsManagement } from "@/components/CommunityAssetsManagement";
import { CommunityFieldsManagement } from "@/components/CommunityFieldsManagement";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { AreaChart, Area, XAxis, YAxis } from "recharts";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Admin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isDebugMode: debugMode, useMockData } = useDebug();
  const isMobile = useIsMobile();

  const toggleDebugMode = (checked: boolean) => {
    const next = new URLSearchParams(searchParams);
    // Use explicit true/false so useDebug can persist the preference to localStorage reliably.
    next.set("debug", checked ? "true" : "false");
    setSearchParams(next, { replace: true });
  };
  
  // Fetch real data when not in debug mode
  const { data: realProfiles = [], isLoading: profilesLoading } = useProfiles();
  const { data: realConnections = [], isLoading: connectionsLoading } = useQuery({
    queryKey: ["all-connections"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("connections")
        .select("id,from_user_id,to_user_id,type,community_id,created_at,updated_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !debugMode
  });

  const profiles = useMockData ? mockProfiles : realProfiles;
  const connections = useMockData ? mockConnections : realConnections;
  const isLoading = !useMockData && (profilesLoading || connectionsLoading);

  // Daily growth data (last 14 days)
  const getDailyGrowth = () => {
    const days: { day: string; connections: number; profiles: number }[] = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dayLabel = `${date.getDate()}/${date.getMonth() + 1}`;
      // Simulate growth - in real app would query by created_at
      const progress = (14 - i) / 14;
      days.push({
        day: dayLabel,
        connections: Math.floor(connections.length * progress),
        profiles: Math.floor(profiles.length * progress),
      });
    }
    return days;
  };
  const growthData = getDailyGrowth();

  const chartConfig = {
    value: { label: "כמות" },
    connections: { label: "חיבורים", color: "hsl(270, 80%, 60%)" },
    profiles: { label: "משתתפים", color: "hsl(330, 80%, 60%)" },
  };

  const pages = [
    { path: "/", label: "דף הבית", icon: Home },
    { path: "/profile", label: "פרופיל", icon: User },
    { path: "/network", label: "רשת", icon: Network },
    { path: "/my-network", label: "הרשת שלי", icon: Link2 },
    { path: "/analytics", label: "אנליטיקס", icon: BarChart3 },
    { path: "/onboarding", label: "אונבורדינג", icon: Settings },
  ];

  return (
    <Layout>
      <div className="space-y-6 pb-20 md:pb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Database className="h-6 w-6 text-primary" />
            QA & Debug
          </h1>
          <p className="mt-1 text-muted-foreground">גישה מהירה לכל הדפים וסקירת נתונים</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>מצב נוכחי</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant={debugMode ? "destructive" : "default"}>
                  {debugMode ? "Debug - נתוני דוגמה" : "רגיל - נתונים אמיתיים"}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="debug-toggle" className="text-sm text-muted-foreground">מצב Debug</Label>
                <Switch id="debug-toggle" checked={debugMode} onCheckedChange={toggleDebugMode} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>ניווט מהיר</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {pages.map(({ path, label, icon: Icon }) => (
                <Button key={path} variant="outline" asChild className="justify-start">
                  <Link to={path + (debugMode ? "?debug=true" : "")}>
                    <Icon className="h-4 w-4 ml-2" />
                    {label}
                  </Link>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <CommunityAssetsManagement />

        <CommunityFieldsManagement />


        <CohortManagement />


        <RoleManagement />

        <UserManagement />

        <IssueReportsManagement />

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  פרופילים ({profiles.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {profiles.length === 0 ? (
                    <p className="text-sm text-muted-foreground">אין פרופילים</p>
                  ) : (
                    profiles.map((profile) => (
                      <div key={profile.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50 text-sm">
                        <div>
                          <span className="font-medium">{profile.full_name}</span>
                          <span className="text-muted-foreground mr-2">({profile.city || "ללא עיר"})</span>
                        </div>
                        {profile.occupation && (
                          <Badge variant="secondary" className="text-xs">
                            {occupationLabels[profile.occupation as keyof typeof occupationLabels]}
                          </Badge>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Link2 className="h-5 w-5 text-primary" />
                  חיבורים ({connections.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {connections.length === 0 ? (
                    <p className="text-sm text-muted-foreground">אין חיבורים</p>
                  ) : (
                    connections.map((c) => {
                      const from = profiles.find(p => p.id === c.from_user_id)?.full_name || c.from_user_id.slice(0, 8);
                      const to = profiles.find(p => p.id === c.to_user_id)?.full_name || c.to_user_id.slice(0, 8);
                      return (
                        <div key={c.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50 text-sm">
                          <span>{from} → {to}</span>
                          <Badge variant="outline" className="text-xs">{c.type}</Badge>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Network Growth Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              צמיחת הרשת
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[280px] w-full">
              <AreaChart data={growthData}>
                <defs>
                  <linearGradient id="colorConnections" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(270, 80%, 60%)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="hsl(270, 80%, 60%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorProfiles" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(330, 80%, 60%)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="hsl(330, 80%, 60%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 10 }}
                  interval={isMobile ? 2 : 1}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="connections"
                  name="חיבורים"
                  stroke="hsl(270, 80%, 60%)"
                  fillOpacity={1}
                  fill="url(#colorConnections)"
                />
                <Area
                  type="monotone"
                  dataKey="profiles"
                  name="משתתפים"
                  stroke="hsl(330, 80%, 60%)"
                  fillOpacity={1}
                  fill="url(#colorProfiles)"
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
