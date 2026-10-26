import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useCommunity } from "@/contexts/CommunityContext";

export type IssueReportStatus = "open" | "in_progress" | "resolved" | "closed";

export interface IssueReport {
  id: string;
  user_id: string;
  reporter_email: string;
  subject: string;
  description: string;
  page_url: string | null;
  status: IssueReportStatus;
  created_at: string;
}

export function useIssueReports() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { communityId } = useCommunity();

  // Fetch all issue reports (for admins)
  const { data: reports = [], isLoading, error } = useQuery({
    queryKey: ["issue-reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("issue_reports")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as IssueReport[];
    },
  });

  // Create a new issue report
  const createReport = useMutation({
    mutationFn: async (report: { subject: string; description: string; page_url: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("לא מחובר");
      if (!communityId) throw new Error("Community not loaded");

      const { data, error } = await supabase
        .from("issue_reports")
        .insert({
          user_id: user.id,
          reporter_email: user.email || "",
          subject: report.subject,
          description: report.description,
          page_url: report.page_url,
          community_id: communityId,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["issue-reports"] });
      toast({
        title: "הדיווח נשלח בהצלחה",
        description: "תודה על הדיווח, נטפל בבעיה בהקדם",
      });
    },
    onError: (error) => {
      toast({
        title: "שגיאה בשליחת הדיווח",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update issue report status (for admins)
  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: IssueReportStatus }) => {
      const { data, error } = await supabase
        .from("issue_reports")
        .update({ status })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["issue-reports"] });
      toast({
        title: "הסטטוס עודכן",
      });
    },
    onError: (error) => {
      toast({
        title: "שגיאה בעדכון הסטטוס",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    reports,
    isLoading,
    error,
    createReport,
    updateStatus,
  };
}
