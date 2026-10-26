import { z } from "zod";

// Profile validation schema
export const profileUpdateSchema = z.object({
  full_name: z.string().min(1, "שם מלא חובה").max(100, "שם ארוך מדי").trim(),
  phone: z.string()
    .regex(/^[\d\s+\-()]*$/, "מספר טלפון לא תקין")
    .max(20, "מספר טלפון ארוך מדי")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
  city: z.string()
    .max(100, "שם עיר ארוך מדי")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
  occupation: z.enum([
    "philanthropy",
    "cultural_center",
    "entrepreneurship",
    "artist",
    "other"
  ]).nullable().optional(),
  looking_for: z.string()
    .max(500, "הטקסט ארוך מדי (מקסימום 500 תווים)")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
  can_offer: z.string()
    .max(500, "הטקסט ארוך מדי (מקסימום 500 תווים)")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
  social_account: z.string()
    .max(500, "קישור או שם משתמש ארוך מדי")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
  avatar_url: z.string()
    .url("קישור לא תקין")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
  organization: z.string()
    .max(200, "שם הארגון ארוך מדי (מקסימום 200 תווים)")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
  role: z.string()
    .max(100, "תפקיד ארוך מדי (מקסימום 100 תווים)")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
  hidden_from_directory: z.boolean().optional(),
  terms_accepted_at: z.string().nullable().optional(),

});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

// Auth validation schemas
export const signUpSchema = z.object({
  email: z.string()
    .min(1, "אימייל חובה")
    .email("כתובת אימייל לא תקינה")
    .max(255, "כתובת אימייל ארוכה מדי"),
  password: z.string()
    .min(6, "סיסמה חייבת להכיל לפחות 6 תווים")
    .max(72, "סיסמה ארוכה מדי"),
  fullName: z.string()
    .min(1, "שם מלא חובה")
    .max(100, "שם ארוך מדי")
    .trim(),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: "יש לאשר את תנאי השימוש ומדיניות הפרטיות" }),
  }),
});

export const signInSchema = z.object({
  email: z.string()
    .min(1, "אימייל חובה")
    .email("כתובת אימייל לא תקינה")
    .max(255, "כתובת אימייל ארוכה מדי"),
  password: z.string()
    .min(1, "סיסמה חובה")
    .max(72, "סיסמה ארוכה מדי"),
});

// Connection validation schemas
export const addConnectionSchema = z.object({
  toUserId: z.string().uuid("מזהה משתמש לא תקין"),
  type: z.enum(["want_to_talk", "talked_continue", "collaborated"], {
    errorMap: () => ({ message: "סוג חיבור לא תקין" })
  }),
  notes: z.string()
    .max(1000, "ההערות ארוכות מדי (מקסימום 1000 תווים)")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
});

export type AddConnectionInput = z.infer<typeof addConnectionSchema>;

export const updateConnectionNotesSchema = z.object({
  connectionId: z.string().uuid("מזהה חיבור לא תקין"),
  notes: z.string()
    .max(1000, "ההערות ארוכות מדי (מקסימום 1000 תווים)")
    .nullable()
    .optional()
    .transform(val => val === "" ? null : val),
});

export type UpdateConnectionNotesInput = z.infer<typeof updateConnectionNotesSchema>;

export const updateConnectionTypeSchema = z.object({
  connectionId: z.string().uuid("מזהה חיבור לא תקין"),
  type: z.enum(["want_to_talk", "talked_continue", "collaborated"], {
    errorMap: () => ({ message: "סוג חיבור לא תקין" })
  }),
});

export type UpdateConnectionTypeInput = z.infer<typeof updateConnectionTypeSchema>;
