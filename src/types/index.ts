// Occupation types matching database enum
export type OccupationField = "philanthropy" | "cultural_center" | "entrepreneurship" | "artist" | "local_authority" | "other";

export const occupationLabels: Record<OccupationField, string> = {
  philanthropy: "פילנתרופיה",
  cultural_center: "מרכז תרבות",
  entrepreneurship: "יזמות",
  artist: "אומנות",
  local_authority: "רשות מקומית",
  other: "אחר",
};

// Cities are loaded from /cities.txt at runtime
// Use the useCities hook to access them
export type IsraeliCity = string;

// Connection types matching database enum
export type ConnectionType = "want_to_talk" | "talked_continue" | "collaborated" | "no_followup";

// Selectable connection types (excludes no_followup from UI options)
export type SelectableConnectionType = "want_to_talk" | "talked_continue" | "collaborated";

export const connectionTypeLabels: Record<SelectableConnectionType, string> = {
  want_to_talk: "רוצה לדבר",
  talked_continue: "מדברים / ממשיכים",
  collaborated: "שיתוף פעולה",
};

export const connectionTypeDescriptions: Record<SelectableConnectionType, string> = {
  want_to_talk: "מעוניין/ת להתחיל שיחה",
  talked_continue: "דיברנו ורוצים להמשיך את השיחה",
  collaborated: "עבדנו יחד או שיתפנו פעולה באופן פעיל",
};

export interface UserProfile {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  socialAccount?: string;
  city?: IsraeliCity;
  occupation?: OccupationField;
  canOffer?: string;
  createdAt: Date;
}

export interface Connection {
  id: string;
  fromUserId: string;
  toUserId: string;
  type: ConnectionType;
  createdAt: Date;
}

export interface NetworkNode {
  id: string;
  label: string;
  occupation?: OccupationField;
  city?: IsraeliCity;
  connectionCount: number;
}

export interface NetworkEdge {
  id: string;
  source: string;
  target: string;
  type: ConnectionType;
}

