import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useProfilesDirectory, useCurrentProfile, useFullProfile } from "@/hooks/useProfile";
import { ArrowRight } from "lucide-react";
import { ProfileCard } from "@/components/ProfileCard";
import { useIsConnectedToProfile } from "@/hooks/useConnections";

export default function ParticipantProfile() {
  const { id } = useParams();
  const { data: profiles = [] } = useProfilesDirectory();
  const { data: currentProfile } = useCurrentProfile();
  const { isConnectedToProfile } = useIsConnectedToProfile();
  const profile = profiles.find((item) => item.id === id);
  const isOwnProfile = profile?.id === currentProfile?.id;
  const showContactInfo = !!profile && (isOwnProfile || isConnectedToProfile(profile.id));
  const { data: fullProfile } = useFullProfile(profile?.id, showContactInfo);

  if (!profile) {
    return <Layout><div className="text-center py-12">משתתף לא נמצא</div></Layout>;
  }

  const displayProfile = showContactInfo && fullProfile ? { ...profile, ...fullProfile } : profile;
  const connectionStatus = isOwnProfile ? "self" : showContactInfo ? "connected" : "not_connected";

  return (
    <Layout>
      <div className="space-y-6 pb-20 md:pb-6">
        <Link to="/network">
          <Button variant="ghost" size="sm">
            <ArrowRight className="h-4 w-4 ml-1" />
            חזרה
          </Button>
        </Link>
        <Card>
          <CardContent className="pt-6">
            <ProfileCard
              profile={displayProfile}
              variant="card"
              showContactInfo={showContactInfo}
              connectionStatus={connectionStatus}
            />
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
