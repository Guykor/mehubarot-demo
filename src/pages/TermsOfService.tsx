import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export default function TermsOfService() {
  return (
    <div className="min-h-screen gradient-mesh py-10 px-4" dir="rtl">
      <div className="container max-w-3xl mx-auto bg-card/80 backdrop-blur rounded-2xl shadow-elevated p-8 space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gradient">תנאי שימוש</h1>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/auth"><ArrowRight className="h-4 w-4 ml-1" /> חזרה</Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">עדכון אחרון: יוני 2026</p>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">1. כללי</h2>
          <p>השימוש בפלטפורמת "מחוברות" כפוף לתנאים אלה. ההרשמה והשימוש בפלטפורמה מהווים הסכמה לתנאים אלה ולמדיניות הפרטיות.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">2. אחריות המשתמש על המידע</h2>
          <p>המשתמש אחראי באופן בלעדי לדיוק, נכונות וחוקיות המידע שהוא מזין לפרופיל ולתכנים שהוא משתף. אין להעלות מידע מטעה, פוגעני או מידע על אדם אחר ללא הסכמתו.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">3. שימוש מותר</h2>
          <p>הפלטפורמה מיועדת לשימוש אישי לצורכי נטוורקינג ויצירת קשרים בין משתתפי הקהילה בלבד. אין להשתמש בה לפעילות מסחרית, פרסומית או פוליטית ללא אישור מראש.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">4. איסור סקרייפינג ואיסוף המוני</h2>
          <p>אסור באיסור מוחלט לבצע scraping, harvesting, או איסוף אוטומטי או ידני המוני של פרטי משתתפים, פרופילים, חיבורים או כל מידע אחר מהפלטפורמה. הפרת סעיף זה תוביל לחסימה מיידית ועלולה להוביל לנקיטת הליכים משפטיים.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">5. הגבלת אחריות</h2>
          <p>בעלי הפלטפורמה אינם אחראים לתוכן המוזן על-ידי המשתמשים, לתוצאות אינטראקציות בין משתמשים, או לכל נזק ישיר או עקיף שעלול להיגרם משימוש בפלטפורמה.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">6. הסרת אחריות לגבי השירות</h2>
          <p>השירות מסופק כפי שהוא ("AS IS") ללא התחייבות לזמינות מלאה, לרציפות פעולה, או להיעדר תקלות. בעלי הפלטפורמה רשאים להפסיק, להשעות או לשנות את השירות בכל עת.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">7. דין חל וסמכות שיפוט</h2>
          <p>תנאים אלה כפופים לדין מדינת ישראל. סמכות השיפוט הבלעדית בכל סכסוך הנובע מתנאים אלה נתונה לבתי המשפט המוסמכים בישראל.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">8. שינויים בתנאים</h2>
          <p>בעלי הפלטפורמה רשאים לעדכן תנאים אלה מעת לעת. הודעה על שינוי מהותי תופיע בפלטפורמה. המשך השימוש לאחר עדכון מהווה הסכמה לתנאים המעודכנים.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">יצירת קשר</h2>
          <p><a className="text-primary underline" href="mailto:guykornblit@gmail.com">guykornblit@gmail.com</a></p>
        </section>
      </div>
    </div>
  );
}
