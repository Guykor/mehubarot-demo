import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, UserPlus, Trash2, Loader2, Search, Pencil, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useDebug } from "@/hooks/useDebug";

type AppRole = "admin" | "moderator" | "user";

interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
  user_email?: string;
}

const roleLabels: Record<AppRole, string> = {
  admin: "מנהל",
  moderator: "מנחה",
  user: "משתמש",
};

const roleColors: Record<AppRole, "default" | "secondary" | "destructive"> = {
  admin: "destructive",
  moderator: "default",
  user: "secondary",
};

export function RoleManagement() {
  const { isAdmin } = useDebug();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchEmail, setSearchEmail] = useState("");
  const [selectedRole, setSelectedRole] = useState<AppRole>("user");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingRole, setEditingRole] = useState<AppRole>("user");

  // Fetch all user roles (only admins can see this)
  const { data: userRoles = [], isLoading } = useQuery({
    queryKey: ["user-roles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch emails for each user via admin-only RPC (email column is private)
      const userIds = Array.from(new Set((data || []).map((r: any) => r.user_id)));
      const emailMap = new Map<string, string>();
      if (userIds.length) {
        const { data: emailRows } = await supabase.rpc("admin_get_emails_for_user_ids", { _user_ids: userIds });
        (emailRows as Array<{ user_id: string; email: string }> | null)?.forEach((row) => {
          emailMap.set(row.user_id, row.email);
        });
      }

      const rolesWithEmail: UserRole[] = (data || []).map((role: any) => ({
        ...role,
        user_email: emailMap.get(role.user_id) || role.user_id.slice(0, 8) + "...",
      }));

      return rolesWithEmail;
    },
    enabled: isAdmin,
  });

  // Add role mutation
  const addRoleMutation = useMutation({
    mutationFn: async ({ email, role }: { email: string; role: AppRole }) => {
      const { data: foundUserId, error: profileError } = await supabase
        .rpc("admin_find_user_id_by_email", { _email: email });

      if (profileError) throw profileError;
      if (!foundUserId) throw new Error("משתמש לא נמצא עם כתובת אימייל זו");
      const profile = { user_id: foundUserId as unknown as string };

      const { data: existing } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_id", profile.user_id)
        .eq("role", role)
        .maybeSingle();

      if (existing) throw new Error("למשתמש כבר יש תפקיד זה");

      const { data, error } = await supabase
        .from("user_roles")
        .insert({ user_id: profile.user_id, role })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-roles"] });
      setSearchEmail("");
      toast({ title: "התפקיד נוסף בהצלחה" });
    },
    onError: (error: Error) => {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
    },
  });

  // Update role mutation
  const updateRoleMutation = useMutation({
    mutationFn: async ({ roleId, newRole }: { roleId: string; newRole: AppRole }) => {
      const { error } = await supabase
        .from("user_roles")
        .update({ role: newRole })
        .eq("id", roleId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-roles"] });
      setEditingId(null);
      toast({ title: "התפקיד עודכן בהצלחה" });
    },
    onError: (error: Error) => {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
    },
  });

  // Remove role mutation
  const removeRoleMutation = useMutation({
    mutationFn: async (roleId: string) => {
      const { error } = await supabase.from("user_roles").delete().eq("id", roleId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-roles"] });
      toast({ title: "התפקיד הוסר בהצלחה" });
    },
    onError: (error: Error) => {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
    },
  });

  const handleAddRole = () => {
    if (!searchEmail.trim()) return;
    addRoleMutation.mutate({ email: searchEmail.trim(), role: selectedRole });
  };

  const handleStartEdit = (ur: UserRole) => {
    setEditingId(ur.id);
    setEditingRole(ur.role);
  };

  const handleSaveEdit = (roleId: string) => {
    updateRoleMutation.mutate({ roleId, newRole: editingRole });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  if (!isAdmin) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <Shield className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>רק מנהלים יכולים לנהל תפקידים</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          ניהול תפקידים
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add role form */}
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="הזן אימייל של משתמש..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              className="pr-9"
              dir="ltr"
            />
          </div>
          <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as AppRole)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="user">משתמש</SelectItem>
              <SelectItem value="moderator">מנחה</SelectItem>
              <SelectItem value="admin">מנהל</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={handleAddRole}
            disabled={!searchEmail.trim() || addRoleMutation.isPending}
          >
            {addRoleMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          כל משתמש עם תפקיד (משתמש/מנחה/מנהל) יכול לגשת למצב Debug בייצור. רק מנהלים יכולים לנהל תפקידים.
        </p>

        {/* Role list */}
        {isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : userRoles.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            אין תפקידים מוגדרים עדיין
          </p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {userRoles.map((ur) => (
              <div
                key={ur.id}
                className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-mono" dir="ltr">
                    {ur.user_email}
                  </span>
                  {editingId === ur.id ? (
                    <Select value={editingRole} onValueChange={(v) => setEditingRole(v as AppRole)}>
                      <SelectTrigger className="w-24 h-7">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">משתמש</SelectItem>
                        <SelectItem value="moderator">מנחה</SelectItem>
                        <SelectItem value="admin">מנהל</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant={roleColors[ur.role]}>{roleLabels[ur.role]}</Badge>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {editingId === ur.id ? (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-green-600 hover:text-green-700"
                        onClick={() => handleSaveEdit(ur.id)}
                        disabled={updateRoleMutation.isPending}
                      >
                        {updateRoleMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={handleCancelEdit}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => handleStartEdit(ur)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => removeRoleMutation.mutate(ur.id)}
                        disabled={removeRoleMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}