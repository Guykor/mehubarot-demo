import { useState, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface AvatarUploadProps {
  currentAvatarUrl?: string | null;
  fullName: string;
  onAvatarChange: (url: string | null) => void;
}

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000; // 1 second

async function uploadWithRetry(
  bucket: string,
  filePath: string,
  file: File,
  options: { upsert: boolean; contentType: string },
  retries = MAX_RETRIES
): Promise<{ error: Error | null }> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, options);
      
      if (!error) {
        return { error: null };
      }
      
      lastError = error;
      
      // Don't retry on permission errors
      if (error.message?.includes("permission") || error.message?.includes("policy")) {
        break;
      }
      
      // Wait before retrying with exponential backoff
      if (attempt < retries - 1) {
        const delay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      
      if (attempt < retries - 1) {
        const delay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  return { error: lastError };
}

export function AvatarUpload({ currentAvatarUrl, fullName, onAvatarChange }: AvatarUploadProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast({
        title: "סוג קובץ לא נתמך",
        description: "אנא בחר תמונה בפורמט JPG, PNG, GIF או WebP",
        variant: "destructive",
      });
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: "הקובץ גדול מדי",
        description: "גודל מקסימלי 2MB",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    try {
      // Create file path: {user_id}/avatar.{extension}
      const fileExtension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${user.id}/avatar.${fileExtension}`;

      // Delete any existing avatar first
      const { data: existingFiles } = await supabase.storage
        .from("avatars")
        .list(user.id);

      if (existingFiles && existingFiles.length > 0) {
        const filesToDelete = existingFiles.map((f) => `${user.id}/${f.name}`);
        await supabase.storage.from("avatars").remove(filesToDelete);
      }

      // Upload new avatar with retry logic
      const { error: uploadError } = await uploadWithRetry(
        "avatars",
        filePath,
        file,
        {
          upsert: true,
          contentType: file.type,
        }
      );

      if (uploadError) {
        // Provide more specific error messages
        if (uploadError.message?.includes("timeout") || uploadError.message?.includes("504")) {
          throw new Error("הזמן הקצוב להעלאה פג. נסה שוב או נסה תמונה קטנה יותר.");
        }
        if (uploadError.message?.includes("network") || uploadError.message?.includes("fetch")) {
          throw new Error("בעיית חיבור לאינטרנט. בדוק את החיבור ונסה שוב.");
        }
        throw uploadError;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      // Add cache buster to force refresh
      const urlWithCacheBuster = `${publicUrl}?t=${Date.now()}`;
      
      onAvatarChange(urlWithCacheBuster);
      toast({ title: "התמונה הועלתה בהצלחה" });
    } catch (error: any) {
      console.error("Upload error:", error);
      toast({
        title: "שגיאה בהעלאת התמונה",
        description: error.message || "אירעה שגיאה, נסה שוב מאוחר יותר",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative group">
        <Avatar className="h-24 w-24 border-4 border-primary/20">
          <AvatarImage src={currentAvatarUrl || undefined} alt={fullName} />
          <AvatarFallback className="bg-primary/20 text-primary text-2xl font-bold">
            {initials}
          </AvatarFallback>
        </Avatar>
        
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="absolute inset-0 flex items-center justify-center rounded-full bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:cursor-not-allowed"
        >
          {isUploading ? (
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          ) : (
            <Camera className="h-8 w-8 text-primary" />
          )}
        </button>
        
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_TYPES.join(",")}
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>
      
      <p className="text-xs text-muted-foreground text-center">
        לחץ לשינוי תמונה
        <br />
        <span className="text-[10px]">JPG, PNG, GIF או WebP (עד 2MB)</span>
      </p>
    </div>
  );
}
