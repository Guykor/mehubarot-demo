import { Bug, ExternalLink, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useIssueReports, IssueReportStatus } from "@/hooks/useIssueReports";
import { format } from "date-fns";
import { he } from "date-fns/locale";

const statusLabels: Record<IssueReportStatus, string> = {
  open: "פתוח",
  in_progress: "בטיפול",
  resolved: "טופל",
  closed: "סגור",
};

const statusColors: Record<IssueReportStatus, string> = {
  open: "bg-yellow-500/20 text-yellow-600 border-yellow-500/30",
  in_progress: "bg-blue-500/20 text-blue-600 border-blue-500/30",
  resolved: "bg-green-500/20 text-green-600 border-green-500/30",
  closed: "bg-muted text-muted-foreground border-muted",
};

export function IssueReportsManagement() {
  const { reports, isLoading, updateStatus } = useIssueReports();

  const handleStatusChange = (id: string, status: IssueReportStatus) => {
    updateStatus.mutate({ id, status });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bug className="h-5 w-5 text-primary" />
            דיווחי תקלות
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bug className="h-5 w-5 text-primary" />
          דיווחי תקלות ({reports.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {reports.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            אין דיווחי תקלות
          </p>
        ) : (
          <Accordion type="single" collapsible className="space-y-2">
            {reports.map((report) => (
              <AccordionItem
                key={report.id}
                value={report.id}
                className="border rounded-lg px-4 bg-muted/30"
              >
                <AccordionTrigger className="hover:no-underline py-3">
                  <div className="flex items-center gap-3 flex-1 text-right">
                    <Badge
                      variant="outline"
                      className={statusColors[report.status as IssueReportStatus]}
                    >
                      {statusLabels[report.status as IssueReportStatus]}
                    </Badge>
                    <span className="font-medium flex-1 truncate">
                      {report.subject}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(report.created_at), "dd/MM/yyyy", { locale: he })}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-2 pb-4 space-y-4">
                  <div className="space-y-2">
                    <div className="text-sm">
                      <span className="text-muted-foreground">מדווח: </span>
                      <span>{report.reporter_email}</span>
                    </div>
                    {report.page_url && (
                      <div className="text-sm flex items-center gap-1">
                        <span className="text-muted-foreground">עמוד: </span>
                        <a
                          href={report.page_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-1"
                        >
                          {new URL(report.page_url).pathname}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="bg-background/50 rounded-lg p-3">
                    <p className="text-sm whitespace-pre-wrap">{report.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">שנה סטטוס:</span>
                    <Select
                      value={report.status}
                      onValueChange={(value) =>
                        handleStatusChange(report.id, value as IssueReportStatus)
                      }
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">פתוח</SelectItem>
                        <SelectItem value="in_progress">בטיפול</SelectItem>
                        <SelectItem value="resolved">טופל</SelectItem>
                        <SelectItem value="closed">סגור</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </CardContent>
    </Card>
  );
}
