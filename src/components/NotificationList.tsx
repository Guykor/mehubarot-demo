import { useNotifications, useMarkAsRead, useMarkAllAsRead } from "@/hooks/useNotifications";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, CheckCheck, UserPlus, UserMinus, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { he } from "date-fns/locale";

const typeIcons = {
  connection_added: UserPlus,
  connection_removed: UserMinus,
  connection_updated: RefreshCw,
};

export function NotificationList() {
  const { data: notifications, isLoading } = useNotifications();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();

  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0;

  if (isLoading) {
    return (
      <div className="p-4 text-center text-muted-foreground text-sm">
        טוען...
      </div>
    );
  }

  if (!notifications?.length) {
    return (
      <div className="p-8 text-center text-muted-foreground text-sm">
        אין התראות חדשות
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between p-3 border-b border-border/50">
        <h3 className="font-semibold text-sm">התראות</h3>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7 px-2"
            onClick={() => markAllAsRead.mutate()}
            disabled={markAllAsRead.isPending}
          >
            <CheckCheck className="h-3 w-3 ml-1" />
            סמן הכל כנקרא
          </Button>
        )}
      </div>

      <ScrollArea className="max-h-[400px]">
        <div className="flex flex-col">
          {notifications.map((notification) => {
            const Icon = typeIcons[notification.type];
            const initials = notification.actor_profile?.full_name
              ?.split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2) || "?";

            return (
              <div
                key={notification.id}
                className={cn(
                  "flex items-start gap-3 p-3 border-b border-border/30 transition-colors cursor-pointer hover:bg-muted/50",
                  !notification.read && "bg-primary/5"
                )}
                onClick={() => {
                  if (!notification.read) {
                    markAsRead.mutate(notification.id);
                  }
                }}
              >
                <div className="relative">
                  <Avatar className="h-10 w-10">
                    <AvatarImage
                      src={notification.actor_profile?.avatar_url || undefined}
                      alt={notification.actor_profile?.full_name || "משתמש"}
                    />
                    <AvatarFallback className="text-xs bg-primary/10">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div
                    className={cn(
                      "absolute -bottom-1 -right-1 p-1 rounded-full",
                      notification.type === "connection_added" && "bg-green-500",
                      notification.type === "connection_removed" && "bg-red-500",
                      notification.type === "connection_updated" && "bg-blue-500"
                    )}
                  >
                    <Icon className="h-2.5 w-2.5 text-white" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm leading-relaxed">{notification.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDistanceToNow(new Date(notification.created_at), {
                      addSuffix: true,
                      locale: he,
                    })}
                  </p>
                </div>

                {!notification.read && (
                  <div className="flex-shrink-0">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
