import { useState } from "react";
import { UserPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ProfileCard } from "@/components/ProfileCard";
import { AddConnectionSheet } from "@/components/AddConnectionSheet";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { useIsConnectedToProfile } from "@/hooks/useConnections";
import { useCurrentProfile, useFullProfile } from "@/hooks/useProfile";
import { OccupationField } from "@/types";

export interface ProfileForDialog {
  id: string;
  full_name: string;
  avatar_url?: string | null;
  organization?: string | null;
  occupation?: OccupationField | string | null;
  role?: string | null;
  city?: string | null;
  email?: string | null;
  phone?: string | null;
  social_account?: string | null;
  can_offer?: string | null;
  looking_for?: string | null;
}

interface ProfileViewDialogProps {
  profile: ProfileForDialog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  showAddConnection?: boolean;
}

export function ProfileViewDialog({ profile, open, onOpenChange, showAddConnection = true }: ProfileViewDialogProps) {
  const [addConnectionOpen, setAddConnectionOpen] = useState(false);
  const { isConnectedToProfile } = useIsConnectedToProfile();
  const { data: myProfile } = useCurrentProfile();
  const isOwnProfile = myProfile?.id === profile?.id;
  const isConnected = profile ? isConnectedToProfile(profile.id) : false;
  const showContactInfo = isConnected || isOwnProfile;
  const { data: fullProfile } = useFullProfile(profile?.id, open && showContactInfo);

  if (!profile) return null;

  const displayProfile = showContactInfo && fullProfile ? { ...profile, ...fullProfile } : profile;
  const canAddConnection = showAddConnection && !isOwnProfile && !isConnected;
  const connectionStatus = isOwnProfile ? "self" : isConnected ? "connected" : "not_connected";

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="sr-only">פרופיל {profile.full_name}</DialogTitle>
          </DialogHeader>
          <ProfileCard
            profile={{
              id: displayProfile.id,
              full_name: displayProfile.full_name,
              avatar_url: displayProfile.avatar_url,
              organization: displayProfile.organization,
              occupation: displayProfile.occupation as OccupationField | null,
              role: displayProfile.role,
              city: displayProfile.city,
              email: displayProfile.email,
              phone: displayProfile.phone,
              social_account: displayProfile.social_account,
              can_offer: displayProfile.can_offer,
              looking_for: displayProfile.looking_for,
            }}
            variant="dialog"
            showContactInfo={showContactInfo}
            connectionStatus={connectionStatus}
            actionButton={
              <div className="flex flex-wrap items-center gap-2">
                {!isOwnProfile && !isConnected && (
                  <p className="w-full text-xs text-muted-foreground">שליחת בקשת חיבור תפתח את פרטי הקשר לאחר אישור</p>
                )}
                {showContactInfo && displayProfile.phone && (
                  <WhatsAppButton
                    phone={displayProfile.phone}
                    recipientName={displayProfile.full_name}
                    variant="full"
                    size="sm"
                  />
                )}
                {canAddConnection && (
                  <Button
                    size="sm"
                    onClick={() => setAddConnectionOpen(true)}
                    className="gradient-primary text-primary-foreground"
                  >
                    <UserPlus className="h-4 w-4 ml-1" />
                    שליחת בקשת חיבור
                  </Button>
                )}
              </div>
            }
          />
        </DialogContent>
      </Dialog>
      <AddConnectionSheet
        open={addConnectionOpen}
        onOpenChange={setAddConnectionOpen}
        preSelectedProfileId={profile.id}
      />
    </>
  );
}

export function useProfileDialog() {
  const [selectedProfile, setSelectedProfile] = useState<ProfileForDialog | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openProfile = (profile: ProfileForDialog) => {
    setSelectedProfile(profile);
    setIsOpen(true);
  };

  const closeProfile = () => setIsOpen(false);

  return {
    selectedProfile,
    isOpen,
    openProfile,
    closeProfile,
    setIsOpen,
  };
}
