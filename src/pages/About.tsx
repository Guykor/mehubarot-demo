import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Users, ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export const aboutContent = {
  title: "כנס תרבות בונה מקום",
  paragraphs: [
    "ברוכים הבאים לאפליקציה של כנס תרבות בונה מקום – כאן תוכלו להכיר משתתפים אחרים ולרקום קשרים משמעותיים שיכולים להוביל לשיתופי פעולה לעתיד.",
    "במקום להחליף טלפונים או מיילים, כל הפרטים יהיו כאן ובמהלך היום תוכלו לסמן עם מי אתם רוצים להתחבר ובאיזה אופן."
  ]
};

export default function About() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center p-4 gradient-mesh relative overflow-hidden">
      {/* Decorative orbs */}
      <div className="absolute top-1/4 -right-20 w-80 h-80 rounded-full bg-gradient-to-br from-primary/30 to-accent/20 blur-3xl animate-float" />
      <div className="absolute bottom-1/4 -left-20 w-80 h-80 rounded-full bg-gradient-to-br from-sage/20 to-primary/20 blur-3xl animate-float" style={{ animationDelay: "-3s" }} />
      
      <Card className="w-full max-w-lg glass shadow-elevated animate-fade-in relative z-10">
        <CardContent className="pt-8 pb-6 px-6">
          <div className="flex justify-center mb-6">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl gradient-primary shadow-glow-primary animate-pulse-glow">
              <Users className="h-10 w-10 text-primary-foreground" />
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-gradient text-center mb-6">
            {aboutContent.title}
          </h1>
          
          <div className="space-y-4 text-center">
            {aboutContent.paragraphs.map((paragraph, index) => (
              <p key={index} className="text-muted-foreground leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            <Link to={user ? "/" : "/auth"}>
              <Button className="h-12 px-8 gradient-primary shadow-glow-primary hover:shadow-glow text-base gap-2">
                <ArrowLeft className="h-5 w-5" />
                {user ? "חזרה לאפליקציה" : "כניסה / הרשמה"}
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
