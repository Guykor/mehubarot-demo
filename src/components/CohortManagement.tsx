import { useState } from "react";
import { useCohorts, useCreateCohort, useUpdateCohort, useDeleteCohort } from "@/hooks/useCohorts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { he } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

interface CohortFormData {
  name: string;
  start_date: string;
  end_date: string;
}

export function CohortManagement() {
  const { data: cohorts, isLoading } = useCohorts();
  const createCohort = useCreateCohort();
  const updateCohort = useUpdateCohort();
  const deleteCohort = useDeleteCohort();
  const { toast } = useToast();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCohort, setEditingCohort] = useState<{ id: string } & CohortFormData | null>(null);
  const [formData, setFormData] = useState<CohortFormData>({
    name: "",
    start_date: "",
    end_date: "",
  });

  // Fetch member counts for all cohorts
  const { data: memberCounts } = useQuery({
    queryKey: ["cohort-member-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profile_cohorts")
        .select("cohort_id");
      
      if (error) throw error;
      
      const counts: Record<string, number> = {};
      data?.forEach(pc => {
        counts[pc.cohort_id] = (counts[pc.cohort_id] || 0) + 1;
      });
      return counts;
    }
  });

  const resetForm = () => {
    setFormData({ name: "", start_date: "", end_date: "" });
    setEditingCohort(null);
  };

  const handleCreate = async () => {
    if (!formData.name || !formData.start_date || !formData.end_date) {
      toast({
        title: "שגיאה",
        description: "יש למלא את כל השדות",
        variant: "destructive",
      });
      return;
    }

    try {
      await createCohort.mutateAsync(formData);
      toast({
        title: "מחזור נוצר",
        description: `המחזור "${formData.name}" נוצר בהצלחה`,
      });
      setIsCreateOpen(false);
      resetForm();
    } catch (error: any) {
      toast({
        title: "שגיאה",
        description: error.message || "לא ניתן ליצור את המחזור",
        variant: "destructive",
      });
    }
  };

  const handleUpdate = async () => {
    if (!editingCohort) return;

    try {
      await updateCohort.mutateAsync({
        id: editingCohort.id,
        name: formData.name,
        start_date: formData.start_date,
        end_date: formData.end_date,
      });
      toast({
        title: "מחזור עודכן",
        description: `המחזור "${formData.name}" עודכן בהצלחה`,
      });
      setEditingCohort(null);
      resetForm();
    } catch (error: any) {
      toast({
        title: "שגיאה",
        description: error.message || "לא ניתן לעדכן את המחזור",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteCohort.mutateAsync(id);
      toast({
        title: "מחזור נמחק",
        description: `המחזור "${name}" נמחק בהצלחה`,
      });
    } catch (error: any) {
      toast({
        title: "שגיאה",
        description: error.message || "לא ניתן למחוק את המחזור",
        variant: "destructive",
      });
    }
  };

  const openEditDialog = (cohort: { id: string; name: string; start_date: string; end_date: string }) => {
    setEditingCohort(cohort);
    setFormData({
      name: cohort.name,
      start_date: cohort.start_date.split("T")[0],
      end_date: cohort.end_date.split("T")[0],
    });
  };

  const formatDate = (dateStr: string) => {
    return format(new Date(dateStr), "d בMMMM yyyy", { locale: he });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            ניהול מחזורים
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">טוען...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            ניהול מחזורים
          </CardTitle>
          <CardDescription>
            הגדר את תקופות ההרשמה למחזורים שונים
          </CardDescription>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-1" />
              מחזור חדש
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>יצירת מחזור חדש</DialogTitle>
              <DialogDescription>
                הגדר את פרטי המחזור החדש
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">שם המחזור</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="לדוגמה: יום 1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_date">תאריך התחלה</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_date">תאריך סיום</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setIsCreateOpen(false); resetForm(); }}>
                ביטול
              </Button>
              <Button onClick={handleCreate} disabled={createCohort.isPending}>
                יצירה
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {(!cohorts || cohorts.length === 0) ? (
          <div className="text-center py-8 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>אין מחזורים מוגדרים</p>
            <p className="text-sm">צור מחזור ראשון כדי לאפשר הרשמה</p>
          </div>
        ) : (
          <div className="space-y-3">
            {cohorts.map((cohort) => (
              <div
                key={cohort.id}
                className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border border-border/50"
              >
                <div className="flex items-center gap-4">
                  <div>
                    <h4 className="font-medium">{cohort.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(cohort.start_date)} - {formatDate(cohort.end_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>{memberCounts?.[cohort.id] || 0} משתתפים</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Dialog open={editingCohort?.id === cohort.id} onOpenChange={(open) => !open && setEditingCohort(null)}>
                    <DialogTrigger asChild>
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(cohort)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>עריכת מחזור</DialogTitle>
                        <DialogDescription>
                          עדכן את פרטי המחזור
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="edit-name">שם המחזור</Label>
                          <Input
                            id="edit-name"
                            value={formData.name}
                            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="edit-start_date">תאריך התחלה</Label>
                            <Input
                              id="edit-start_date"
                              type="date"
                              value={formData.start_date}
                              onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-end_date">תאריך סיום</Label>
                            <Input
                              id="edit-end_date"
                              type="date"
                              value={formData.end_date}
                              onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                            />
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => { setEditingCohort(null); resetForm(); }}>
                          ביטול
                        </Button>
                        <Button onClick={handleUpdate} disabled={updateCohort.isPending}>
                          שמירה
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>מחיקת מחזור</AlertDialogTitle>
                        <AlertDialogDescription>
                          האם אתה בטוח שברצונך למחוק את המחזור "{cohort.name}"?
                          {(memberCounts?.[cohort.id] || 0) > 0 && (
                            <span className="block mt-2 text-destructive font-medium">
                              שים לב: למחזור זה יש {memberCounts?.[cohort.id]} משתתפים רשומים.
                            </span>
                          )}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(cohort.id, cohort.name)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          מחיקה
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
