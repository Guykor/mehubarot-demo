import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useDebug } from "@/hooks/useDebug";
import { Users, Mail, Loader2, Search, Copy, Check, Key } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";

interface AdminUser {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  full_name: string | null;
}

export function UserManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAdmin } = useDebug();
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmResetUser, setConfirmResetUser] = useState<AdminUser | null>(null);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showSetPassword, setShowSetPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");

  // Fetch all users via edge function
  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await supabase.functions.invoke("admin-reset-password", {
        body: { action: "list-users" },
      });

      if (response.error) throw response.error;
      return response.data.users as AdminUser[];
    },
    enabled: isAdmin,
  });

  // Send password reset mutation
  const resetMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await supabase.functions.invoke("admin-reset-password", {
        body: { action: "send-reset-email", email },
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: (data) => {
      if (data.resetLink) {
        setResetLink(data.resetLink);
      } else {
        toast({
          title: "נשלח בהצלחה",
          description: "קישור לאיפוס סיסמה נוצר",
        });
        setConfirmResetUser(null);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "שגיאה",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Set password directly mutation
  const setPasswordMutation = useMutation({
    mutationFn: async ({ userId, password }: { userId: string; password: string }) => {
      const response = await supabase.functions.invoke("admin-reset-password", {
        body: { action: "set-password", userId, newPassword: password },
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: () => {
      toast({
        title: "הסיסמה עודכנה",
        description: "הסיסמה החדשה נקבעה בהצלחה. שתף אותה עם המשתמש.",
      });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({
        title: "שגיאה",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCopyLink = async () => {
    if (resetLink) {
      await navigator.clipboard.writeText(resetLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "הקישור הועתק",
        description: "ניתן לשתף את הקישור עם המשתמש",
      });
    }
  };

  const handleCloseDialog = () => {
    setConfirmResetUser(null);
    setResetLink(null);
    setCopied(false);
    setShowSetPassword(false);
    setNewPassword("");
  };

  if (!isAdmin) {
    return null;
  }

  // Filter users based on search query
  const filteredUsers = users.filter(user => 
    user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5 text-primary" />
          ניהול משתמשים ואיפוס סיסמאות
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search input */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="חיפוש לפי אימייל או שם..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10"
          />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : error ? (
          <p className="text-sm text-destructive text-center py-4">
            שגיאה בטעינת משתמשים
          </p>
        ) : filteredUsers.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            {searchQuery ? "לא נמצאו משתמשים" : "אין משתמשים רשומים"}
          </p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/50 gap-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">
                      {user.full_name || "ללא שם"}
                    </span>
                    <Badge variant="outline" className="text-xs shrink-0">
                      {user.email}
                    </Badge>
                  </div>
                  <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                    <span>
                      נרשם: {format(new Date(user.created_at), "dd/MM/yyyy")}
                    </span>
                    {user.last_sign_in_at && (
                      <span>
                        התחברות אחרונה: {format(new Date(user.last_sign_in_at), "dd/MM/yyyy HH:mm")}
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmResetUser(user)}
                  className="shrink-0"
                >
                  <Mail className="h-4 w-4 ml-1" />
                  איפוס סיסמה
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Total count */}
        {!isLoading && !error && (
          <p className="text-xs text-muted-foreground text-center">
            סה"כ: {filteredUsers.length} משתמשים
            {searchQuery && ` (מתוך ${users.length})`}
          </p>
        )}

        {/* Confirmation Dialog */}
        <Dialog open={!!confirmResetUser} onOpenChange={(open) => !open && handleCloseDialog()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {resetLink ? "קישור איפוס סיסמה" : showSetPassword ? "קביעת סיסמה חדשה" : "איפוס סיסמה"}
              </DialogTitle>
              <DialogDescription>
                {resetLink ? (
                  "הקישור נוצר בהצלחה. העתק ושתף אותו עם המשתמש:"
                ) : showSetPassword ? (
                  <>
                    הזן סיסמה חדשה עבור{" "}
                    <strong>{confirmResetUser?.email}</strong>
                  </>
                ) : (
                  <>
                    בחר אפשרות לאיפוס סיסמה עבור{" "}
                    <strong>{confirmResetUser?.email}</strong>
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            {resetLink && (
              <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                <Input
                  value={resetLink}
                  readOnly
                  className="text-xs font-mono"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopyLink}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            )}

            {showSetPassword && !resetLink && (
              <div className="space-y-3">
                <Input
                  type="text"
                  placeholder="סיסמה חדשה (לפחות 6 תווים)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  הסיסמה תיקבע מיד. שתף אותה עם המשתמש בצורה מאובטחת.
                </p>
              </div>
            )}

            <DialogFooter className="flex-col sm:flex-row gap-2">
              {resetLink ? (
                <Button onClick={handleCloseDialog}>סגור</Button>
              ) : showSetPassword ? (
                <>
                  <Button variant="outline" onClick={() => setShowSetPassword(false)}>
                    חזור
                  </Button>
                  <Button
                    onClick={() => confirmResetUser && setPasswordMutation.mutate({ 
                      userId: confirmResetUser.id, 
                      password: newPassword 
                    })}
                    disabled={setPasswordMutation.isPending || newPassword.length < 6}
                  >
                    {setPasswordMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin ml-2" />
                    ) : (
                      <Key className="h-4 w-4 ml-2" />
                    )}
                    קבע סיסמה
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" onClick={handleCloseDialog}>
                    ביטול
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowSetPassword(true)}
                  >
                    <Key className="h-4 w-4 ml-2" />
                    קבע סיסמה ידנית
                  </Button>
                  <Button
                    onClick={() => confirmResetUser && resetMutation.mutate(confirmResetUser.email)}
                    disabled={resetMutation.isPending}
                  >
                    {resetMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin ml-2" />
                    ) : (
                      <Mail className="h-4 w-4 ml-2" />
                    )}
                    צור קישור איפוס
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
