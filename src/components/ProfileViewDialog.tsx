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
import { useCurrentProfile } from "@/hooks/useProfile";
import { OccupationField } from "@/types";

export interface ProfileForDialog {
  id: string;
  full_name: string;
  avatar_url?: string | null;
  organization?: string | null;
  occupation?: OccupationField | string | null;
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
  const { isConnectedToProfile, currentProfile } = useIsConnectedToProfile();
  const { data: myProfile } = useCurrentProfile();

  if (!profile) return null;

  const isOwnProfile = myProfile?.id === profile.id;
  const isConnected = isConnectedToProfile(profile.id);
  const canAddConnection = showAddConnection && !isOwnProfile && !isConnected;

  const connectionStatus = isOwnProfile ? "self" : isConnected ? "connected" : "not_connected";

  const handleAddConnectionClick = () => {
    setAddConnectionOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="sr-only">פרופיל {profile.full_name}</DialogTitle>
          </DialogHeader>
          <ProfileCard
            profile={{
              id: profile.id,
              full_name: profile.full_name,
              avatar_url: profile.avatar_url,
              organization: profile.organization,
              occupation: profile.occupation as OccupationField | null,
              city: profile.city,
              email: profile.email,
              phone: profile.phone,
              social_account: profile.social_account,
              can_offer: profile.can_offer,
              looking_for: profile.looking_for,
            }}
            variant="dialog"
            showContactInfo={isConnected || isOwnProfile}
            connectionStatus={connectionStatus}
            actionButton={
              <div className="flex flex-wrap items-center gap-2">
                {(isConnected || isOwnProfile) && profile.phone && (
                  <WhatsAppButton
                    phone={profile.phone}
                    recipientName={profile.full_name}
                    variant="full"
                    size="sm"
                  />
                )}
                {canAddConnection && (
                  <Button
                    size="sm"
                    onClick={handleAddConnectionClick}
                    className="gradient-primary text-primary-foreground"
                  >
                    <UserPlus className="h-4 w-4 ml-1" />
                    הוספת חיבור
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

// Hook to easily manage profile dialog state
export function useProfileDialog() {
  const [selectedProfile, setSelectedProfile] = useState<ProfileForDialog | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openProfile = (profile: ProfileForDialog) => {
    setSelectedProfile(profile);
    setIsOpen(true);
  };

  const closeProfile = () => {
    setIsOpen(false);
  };

  return {
    selectedProfile,
    isOpen,
    openProfile,
    closeProfile,
    setIsOpen,
  };
}
