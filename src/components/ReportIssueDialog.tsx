import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Bug, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useIssueReports } from "@/hooks/useIssueReports";

interface ReportIssueDialogProps {
  trigger?: React.ReactNode;
}

export function ReportIssueDialog({ trigger }: ReportIssueDialogProps) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const location = useLocation();
  const { createReport } = useIssueReports();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!subject.trim() || !description.trim()) return;

    await createReport.mutateAsync({
      subject: subject.trim(),
      description: description.trim(),
      page_url: window.location.origin + location.pathname,
    });

    setSubject("");
    setDescription("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm" className="gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground">
            <Bug className="h-4 w-4" />
            דווח על תקלה
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bug className="h-5 w-5 text-primary" />
            דווח על תקלה
          </DialogTitle>
          <DialogDescription>
            נתקלת בבעיה? ספר/י לנו ונטפל בהקדם
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subject">נושא התקלה</Label>
            <Input
              id="subject"
              placeholder="תאר/י בקצרה את הבעיה..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              maxLength={100}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">תיאור מפורט</Label>
            <Textarea
              id="description"
              placeholder="תאר/י את הבעיה בפירוט... מה קרה? מה ציפית שיקרה?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={4}
              maxLength={1000}
            />
          </div>
          <div className="text-xs text-muted-foreground">
            עמוד נוכחי: {location.pathname}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              ביטול
            </Button>
            <Button type="submit" disabled={createReport.isPending || !subject.trim() || !description.trim()}>
              {createReport.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  שולח...
                </>
              ) : (
                "שלח דיווח"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
