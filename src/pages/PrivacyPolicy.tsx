import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen gradient-mesh py-10 px-4" dir="rtl">
      <div className="container max-w-3xl mx-auto bg-card/80 backdrop-blur rounded-2xl shadow-elevated p-8 space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gradient">מדיניות פרטיות</h1>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/auth"><ArrowRight className="h-4 w-4 ml-1" /> חזרה</Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">עדכון אחרון: יוני 2026</p>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">מי אנחנו</h2>
          <p>מחוברות היא פלטפורמת נטוורקינג שנועדה לחבר בין משתתפי כנס "תרבות בונה מקום" ולעודד היכרות, שיתופי פעולה והעמקת הקשרים בקהילה.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">איזה מידע אנו אוספים</h2>
          <ul className="list-disc pr-6 space-y-1">
            <li>שם מלא ואימייל (חובה ליצירת חשבון)</li>
            <li>טלפון, עיר, תחום עיסוק, תפקיד, ארגון (אופציונלי)</li>
            <li>קישור לחשבון חברתי (LinkedIn / Instagram) — אופציונלי</li>
            <li>תמונת פרופיל — אופציונלי</li>
            <li>טקסטים חופשיים: "מה אני מחפש" ו"מה אני יכול להציע"</li>
            <li>חיבורים שיצרת עם משתתפים אחרים והערות עליהם</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">למה אנחנו אוספים את המידע</h2>
          <p>המידע משמש אך ורק כדי לאפשר היכרות ונטוורקינג בין משתתפי הכנס — לאפשר לך לאתר אנשים רלוונטיים, להתחבר אליהם וליצור קשר.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">מי רואה את המידע שלך</h2>
          <ul className="list-disc pr-6 space-y-1">
            <li><b>שם, עיר, תחום, ארגון, תמונה, "מה אני מחפש/מציע"</b> — גלויים לכל המשתתפים המחוברים לפלטפורמה.</li>
            <li><b>אימייל, טלפון וחשבון חברתי</b> — חשופים <u>רק</u> למשתתפים שיצרת איתם חיבור הדדי, וכן למנהלי המערכת.</li>
            <li>תוכל בכל רגע להסתיר את הפרופיל שלך משאר המשתתפים מתוך עמוד הפרופיל.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">שמירת מידע</h2>
          <p>המידע נשמר כל עוד החשבון שלך פעיל. תוכל למחוק את החשבון בכל עת מעמוד הפרופיל — פעולה זו מוחקת לצמיתות את הפרופיל, החיבורים וההתראות שלך.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">הזכויות שלך</h2>
          <ul className="list-disc pr-6 space-y-1">
            <li>לצפות ולערוך את כל פרטי הפרופיל בכל עת.</li>
            <li>להסתיר את הפרופיל משאר המשתתפים.</li>
            <li>למחוק את החשבון לצמיתות.</li>
            <li>לפנות אלינו בכל שאלה: <a className="text-primary underline" href="mailto:guykornblit@gmail.com">guykornblit@gmail.com</a></li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">אבטחת מידע</h2>
          <p>הסיסמאות מאוחסנות מגובבות (hashed), כל התקשורת מוצפנת ב-HTTPS, וגישה למידע אישי מוגבלת על-ידי הרשאות ברמת מסד הנתונים.</p>
        </section>
      </div>
    </div>
  );
}
