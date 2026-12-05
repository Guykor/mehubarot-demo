// Deterministic synthetic dataset for the public demo.
// All people and organizations are fictional. A seeded PRNG makes every load identical.
import type { Profile } from "@/hooks/useProfile";
import type { Tables } from "@/integrations/supabase/types";
import type { Cohort, UserCohort } from "@/hooks/useCohorts";
import { DEMO } from "@/lib/demo";

export const MOCK_COMMUNITY_ID = DEMO.communityId;

export type ConnectionStatus = "pending" | "approved" | "declined";
export type Connection = Tables<"connections"> & {
  status: ConnectionStatus;
  responded_at: string | null;
  notes_author_id: string | null;
};
export type Notification = Tables<"notifications">;
export type MockPendingRequest = Connection & {
  profile: Profile;
  direction: "received" | "sent";
};

// ---------- Seeded PRNG (mulberry32) ----------
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261018);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

// ---------- Fixed timeline (event week) ----------
const DAY = 24 * 60 * 60 * 1000;
const EVENT_START = Date.UTC(2026, 9, 18, 7, 0, 0); // 18 Oct 2026
const iso = (ms: number) => new Date(ms).toISOString();

// ---------- Vocabulary ----------
const FEMALE = ["נועה", "מאיה", "תמר", "שירה", "יעל", "מיכל", "רוני", "הילה", "ליאת", "אורית", "דנה", "קרן", "עדי", "סיגל", "ענבל", "רותם", "גלית", "אפרת", "נגה", "הדר", "לינוי", "סמאח", "רנא", "אביגיל", "טל", "חן", "עינב", "אסנת", "מירב", "ליה"];
const MALE = ["איתי", "עומר", "יונתן", "אורי", "דניאל", "נדב", "גיא", "עידו", "אלון", "רועי", "יואב", "אסף", "תומר", "עמית", "ניר", "אביב", "שי", "בועז", "מוחמד", "אחמד", "יוסף", "אליהו", "מתן", "ערן", "דוד", "אריאל", "עמרי", "נועם", "ברק", "שגיא"];
const LAST = ["כהן", "לוי", "מזרחי", "פרץ", "ביטון", "אברהם", "פרידמן", "שפירא", "אזולאי", "דהן", "חדד", "גבאי", "אוחיון", "יוסף", "רוזן", "קפלן", "גולדברג", "סלים", "חורי", "נסאר", "בן דוד", "אלמוג", "שחר", "רביב", "ברגר", "טל", "עמר", "וקנין", "הלוי", "שטרן", "זילברמן", "אדרי", "בירנבאום", "נחום", "סויסה", "ענבר", "קורן", "אשכנזי", "מנסור", "גרינברג"];
const CITIES = ["תל אביב יפו", "ירושלים", "חיפה", "באר שבע", "ראשון לציון", "פתח תקווה", "אשדוד", "נתניה", "הרצליה", "רמת גן", "כפר סבא", "רעננה", "רחובות", "מודיעין־מכבים־רעות", "קריית גת", "זכרון יעקב", "נשר", "אשקלון", "חולון", "גבעתיים"];
const CITY_WEIGHTS = [16, 13, 10, 8, 5, 5, 4, 5, 4, 5, 3, 3, 4, 3, 2, 2, 2, 2, 2, 2];

type Occ = "philanthropy" | "cultural_center" | "entrepreneurship" | "artist" | "local_authority" | "other";
const OCCS: Occ[] = ["philanthropy", "cultural_center", "entrepreneurship", "artist", "local_authority", "other"];

const ROLES: Record<Occ, string[]> = {
  philanthropy: ["מנהלת קרן", "רכז מענקים", "מנהלת שותפויות", "יועץ פילנתרופי", "סמנכ״לית פיתוח משאבים"],
  cultural_center: ["מנהלת מרכז תרבות", "מפיק אירועים", "רכזת קהילה", "מנהל תוכן", "אוצרת"],
  entrepreneurship: ["מייסדת", "מנכ״ל סטארט־אפ", "יזמת חברתית", "מנהל מוצר", "שותף מייסד"],
  artist: ["אמנית רב־תחומית", "מוזיקאי", "צלמת", "כוריאוגרף", "מעצבת גרפית", "שחקן ובמאי"],
  local_authority: ["מנהלת אגף תרבות", "רכז צעירים", "מנהל מחלקת קהילה", "סגנית ראש מועצה", "מתכננת עירונית"],
  other: ["יועצת ארגונית", "חוקר", "עיתונאית", "מנחה קבוצות", "מורה ומחנך"],
};
const ORG_PREFIX: Record<Occ, string[]> = {
  philanthropy: ["קרן", "קרן", "פורום"],
  cultural_center: ["מרכז", "בית", "סדנת"],
  entrepreneurship: ["מעבדת", "חממת", "סטודיו"],
  artist: ["קולקטיב", "סטודיו", "להקת"],
  local_authority: ["מינהלת", "רשות", "אגף"],
  other: ["מכון", "רשת", "עמותת"],
};
const ORG_SUFFIX = ["אופק צפוני", "גשר הזית", "חוט אדום", "שקד וטל", "אור הגבעה", "ניצוץ ירוק", "מרחב פתוח", "נקודת מפגש", "הזרע הטוב", "קו המים", "רקמה עירונית", "שורשים וכנפיים", "כוכב השחר", "חצר הלבנים", "דרך הים", "מגדלור הקהילה", "גל חדש", "פסיפס", "תדר", "עננה"];

const LOOKING: Record<Occ, string[]> = {
  philanthropy: ["פרויקטים קהילתיים עם השפעה מדידה", "יזמים חברתיים בפריפריה", "שותפים למימון משותף"],
  cultural_center: ["אמנים לרזידנסי", "שיתופי פעולה עם רשויות", "מפיקים לפסטיבל קיץ"],
  entrepreneurship: ["משקיעים ראשונים", "שותפים מעולם התרבות", "פיילוט עם רשות מקומית"],
  artist: ["חללי תצוגה", "מימון להפקה", "שיתופי פעולה בין־תחומיים"],
  local_authority: ["תוכניות תרבות לצעירים", "שותפים מהמגזר השלישי", "רעיונות להחייאת מרכז העיר"],
  other: ["ארגונים לליווי", "מחקר משותף", "היכרויות חדשות בתחום"],
};
const OFFER: Record<Occ, string[]> = {
  philanthropy: ["ליווי בכתיבת בקשות מענק", "חיבור לקרנות", "ייעוץ באסטרטגיית גיוס"],
  cultural_center: ["חלל לאירועים", "ניסיון בהפקות קהילתיות", "קהל רחב ומעורב"],
  entrepreneurship: ["חשיבה עסקית ומודלים", "ניסיון בבניית מוצר", "רשת מנטורים"],
  artist: ["סדנאות יצירה", "עיצוב ויזואלי", "מופעים לאירועים"],
  local_authority: ["גישה לתקציבים עירוניים", "חיבור לתושבים", "ידע ברגולציה מקומית"],
  other: ["הנחיית תהליכים", "כתיבה ותוכן", "ניתוח נתונים"],
};
const NOTES = ["נפגשנו בהפסקת הקפה, לקבוע פגישת המשך", "רעיון לשיתוף פעולה בפסטיבל", "להעביר לה את פרטי הקרן", "שיחה מעולה על תרבות בפריפריה", "לבדוק אפשרות לפיילוט משותף", "הכרנו דרך הסדנה של יום 1", "לשלוח מצגת עד סוף השבוע", "חיבור טבעי, אותם ערכים"];

function weightedPick<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

// ---------- Profiles ----------
const N_PROFILES = 120;
const usedNames = new Set<string>();

export const mockProfiles: Profile[] = Array.from({ length: N_PROFILES }, (_, i) => {
  const n = i + 1;
  let full = "";
  do {
    const first = n === 1 ? "נועה" : rand() < 0.55 ? pick(FEMALE) : pick(MALE);
    full = n === 1 ? "נועה אלמוג" : `${first} ${pick(LAST)}`;
  } while (usedNames.has(full));
  usedNames.add(full);
  const occupation: Occ = n === 1 ? "cultural_center" : weightedPick(OCCS, [18, 22, 20, 20, 12, 8]);
  const city = n === 1 ? "חיפה" : weightedPick(CITIES, CITY_WEIGHTS);
  const hasOrg = rand() < 0.85;
  const joined = EVENT_START + int(0, 7) * DAY + int(0, 10) * 60 * 60 * 1000;
  return {
    id: `mock-${n}`,
    user_id: `mock-user-${n}`,
    full_name: full,
    email: `participant${n}@example.com`,
    phone: `050-555${String(1000 + n).slice(-4)}`,
    social_account: rand() < 0.5 ? `linkedin.com/in/demo-user-${n}` : rand() < 0.5 ? `@demo_user_${n}` : null,
    city,
    occupation,
    role: pick(ROLES[occupation]),
    looking_for: pick(LOOKING[occupation]),
    can_offer: pick(OFFER[occupation]),
    avatar_url: null,
    organization: hasOrg ? `${pick(ORG_PREFIX[occupation])} ${pick(ORG_SUFFIX)}` : null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: iso(joined),
    updated_at: iso(joined),
    hidden_from_directory: false,
    terms_accepted_at: iso(joined),
  } as Profile;
});

// ---------- Connections (preferential attachment) ----------
const TARGET_CONNECTIONS = 290;
const DEMO_DEGREE = 12;
const ids = mockProfiles.map((p) => p.id);
// 15 participants without any connection
const isolated = new Set(ids.slice(-15));
const pool = ids.filter((id) => id !== DEMO.profileId && !isolated.has(id));
const degree = new Map<string, number>(ids.map((id) => [id, 0]));
const edgeKeys = new Set<string>();
const edges: [string, string][] = [];
const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
function addEdge(a: string, b: string) {
  if (a === b || edgeKeys.has(key(a, b))) return false;
  edgeKeys.add(key(a, b));
  edges.push([a, b]);
  degree.set(a, degree.get(a)! + 1);
  degree.set(b, degree.get(b)! + 1);
  return true;
}
function prefPick(exclude: string): string {
  const weights = pool.map((id) => (id === exclude ? 0 : Math.pow(degree.get(id)! + 1, 1.3)));
  return weightedPick(pool, weights);
}
// Make sure every pool member gets at least one link, building a scale-free-ish graph.
for (let i = 1; i < pool.length; i++) {
  const prev = pool.slice(0, i);
  const w = prev.map((id) => Math.pow(degree.get(id)! + 1, 1.5));
  addEdge(pool[i], weightedPick(prev, w));
}
// Demo user: exactly 12 connections
while (degree.get(DEMO.profileId)! < DEMO_DEGREE) addEdge(DEMO.profileId, prefPick(DEMO.profileId));
// Fill up the rest
while (edges.length < TARGET_CONNECTIONS) {
  const a = pick(pool);
  addEdge(a, prefPick(a));
}

const TYPES: Connection["type"][] = ["want_to_talk", "talked_continue", "collaborated"];
export const mockConnections: Connection[] = edges.map(([a, b], i) => {
  const type = weightedPick(TYPES, [40, 40, 20]);
  const created = EVENT_START + Math.floor(rand() * 8 * DAY);
  const [from, to] = rand() < 0.5 ? [a, b] : [b, a];
  return {
    id: `conn-${i + 1}`,
    from_user_id: from,
    to_user_id: to,
    type,
    notes: rand() < 0.12 ? pick(NOTES) : null,
    notes_author_id: from,
    status: "approved",
    responded_at: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: iso(created),
    updated_at: iso(created),
  } as Connection;
});

// ---------- Cohorts ----------
export const mockCohorts: Cohort[] = [
  { id: "mock-cohort-1", name: "יום 1", start_date: iso(EVENT_START), end_date: iso(EVENT_START + DAY) },
  { id: "mock-cohort-2", name: "קהילה פעילה (כנס ואחריו)", start_date: iso(EVENT_START), end_date: iso(EVENT_START + 3 * 365 * DAY) },
];
// Virtual "everyone" option so the full network (all profiles and connections) is reachable.
export const ALL_COHORT_ID = "mock-cohort-all";
export const DEFAULT_COHORT_ID = "mock-cohort-2";
const allCohort: Cohort = { id: ALL_COHORT_ID, name: "כל המשתתפים", start_date: iso(EVENT_START), end_date: iso(EVENT_START + 3 * 365 * DAY) };

export interface MockProfileCohort {
  profile_id: string;
  cohort_id: string;
  community_id: string;
  is_initial: boolean;
  joined_at: string;
}

export const mockProfileCohorts: MockProfileCohort[] = mockProfiles.flatMap((p, i) => {
  const rows: MockProfileCohort[] = [];
  const inDay1 = i < 70; // first 70 arrived on day 1
  if (inDay1) rows.push({ profile_id: p.id, cohort_id: "mock-cohort-1", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[0].start_date });
  // Everyone except a few day-1-only participants is in the active community
  if (!inDay1 || i % 5 !== 3) rows.push({ profile_id: p.id, cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: !inDay1, joined_at: p.created_at });
  return rows;
});

// Five extra requests make the approval flow visible on the first load. The
// original 290 relationships stay approved; these are intentionally pending.
const activeProfileIds = new Set(
  mockProfileCohorts
    .filter((pc) => pc.cohort_id === DEFAULT_COHORT_ID)
    .map((pc) => pc.profile_id),
);
const pendingCandidates = mockProfiles
  .filter((profile) =>
    profile.id !== DEMO.profileId &&
    activeProfileIds.has(profile.id) &&
    !edgeKeys.has(key(DEMO.profileId, profile.id)))
  .slice(0, 5);

pendingCandidates.forEach((profile, index) => {
  const received = index < 3;
  const created = EVENT_START + (9 + index) * DAY;
  mockConnections.push({
    id: `pending-${received ? "received" : "sent"}-${received ? index + 1 : index - 2}`,
    from_user_id: received ? profile.id : DEMO.profileId,
    to_user_id: received ? DEMO.profileId : profile.id,
    type: TYPES[index % TYPES.length],
    notes: null,
    notes_author_id: received ? profile.id : DEMO.profileId,
    status: "pending",
    responded_at: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: iso(created),
    updated_at: iso(created),
  });
});

// ---------- Notifications for the demo user ----------
const demoConns = mockConnections
  .filter((c) =>
    c.status === "approved" &&
    (c.from_user_id === DEMO.profileId || c.to_user_id === DEMO.profileId))
  .sort((a, b) => b.created_at.localeCompare(a.created_at));
const otherOf = (c: Connection) => (c.from_user_id === DEMO.profileId ? c.to_user_id : c.from_user_id);
const nameOf = (id: string) => mockProfiles.find((p) => p.id === id)!.full_name;
const NOTIF_SPEC: { type: Notification["type"]; verb: string; read: boolean }[] = [
  { type: "connection_added", verb: "אישר/ה את בקשת החיבור שלך", read: false },
  { type: "connection_updated", verb: "עדכן/ה את החיבור איתך", read: false },
  { type: "connection_added", verb: "אישר/ה את בקשת החיבור שלך", read: false },
  { type: "connection_updated", verb: "עדכן/ה את החיבור איתך", read: true },
  { type: "connection_added", verb: "אישר/ה את בקשת החיבור שלך", read: true },
];
export const mockNotifications: Notification[] = NOTIF_SPEC.map((s, i) => {
  const c = demoConns[i];
  return {
    id: `notif-${i + 1}`,
    user_id: DEMO.userId,
    type: s.type,
    actor_profile_id: otherOf(c),
    connection_id: c.id,
    message: `${nameOf(otherOf(c))} ${s.verb}`,
    read: s.read,
    community_id: MOCK_COMMUNITY_ID,
    created_at: c.created_at,
  } as Notification;
});

// ---------- Helpers ----------
export function isDebugMode(): boolean {
  return true;
}

export function getMockProfileById(id: string): Profile | undefined {
  return mockProfiles.find((p) => p.id === id);
}

export function isMockConnectionVisible(connection: Connection): boolean {
  return connection.status !== "declined";
}

export function isMockConnectionApproved(connection: Connection): boolean {
  return connection.status === "approved";
}

export function getMockConnectionBetween(firstProfileId: string, secondProfileId: string): Connection | undefined {
  return mockConnections.find((connection) =>
    isMockConnectionVisible(connection) &&
    ((connection.from_user_id === firstProfileId && connection.to_user_id === secondProfileId) ||
      (connection.from_user_id === secondProfileId && connection.to_user_id === firstProfileId)));
}

export function getMockConnectionsForUser(profileId: string): Connection[] {
  return mockConnections.filter((connection) =>
    isMockConnectionVisible(connection) &&
    (connection.from_user_id === profileId || connection.to_user_id === profileId));
}

export function getMockPendingRequests(profileId: string): {
  received: MockPendingRequest[];
  sent: MockPendingRequest[];
} {
  const requests = mockConnections
    .filter((connection) =>
      connection.status === "pending" &&
      (connection.from_user_id === profileId || connection.to_user_id === profileId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((connection) => {
      const direction = connection.to_user_id === profileId ? "received" : "sent";
      const otherProfileId = direction === "received" ? connection.from_user_id : connection.to_user_id;
      const profile = getMockProfileById(otherProfileId);
      return profile ? { ...connection, profile, direction } : null;
    })
    .filter((request): request is MockPendingRequest => request !== null);

  return {
    received: requests.filter((request) => request.direction === "received"),
    sent: requests.filter((request) => request.direction === "sent"),
  };
}

let requestSequence = 0;

export function createMockConnectionRequest(
  toUserId: string,
  type: Connection["type"],
  notes?: string,
  fromUserId: string = DEMO.profileId,
): Connection {
  if (fromUserId === toUserId) throw new Error("לא ניתן לשלוח בקשת חיבור לעצמך");
  if (!getMockProfileById(toUserId) || !getMockProfileById(fromUserId)) {
    throw new Error("המשתתף לא נמצא");
  }

  const duplicate = getMockConnectionBetween(fromUserId, toUserId);
  if (duplicate && (duplicate.status === "pending" || duplicate.status === "approved")) {
    throw new Error(
      duplicate.status === "approved"
        ? "כבר קיים חיבור מאושר עם המשתתף הזה"
        : "כבר קיימת בקשת חיבור ממתינה עם המשתתף הזה",
    );
  }

  const now = new Date().toISOString();
  const connection: Connection = {
    id: `mock-request-${++requestSequence}`,
    from_user_id: fromUserId,
    to_user_id: toUserId,
    type,
    notes: notes || null,
    notes_author_id: fromUserId,
    status: "pending",
    responded_at: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: now,
    updated_at: now,
  };
  mockConnections.push(connection);
  return connection;
}

export function respondToMockConnection(
  connectionId: string,
  responderProfileId: string,
  action: "approve" | "decline",
): Connection {
  const connection = mockConnections.find((item) => item.id === connectionId);
  if (!connection || connection.status !== "pending") {
    throw new Error("בקשת החיבור כבר אינה ממתינה");
  }
  if (connection.to_user_id !== responderProfileId) {
    throw new Error("רק מקבל הבקשה יכול לאשר או לדחות אותה");
  }

  const now = new Date().toISOString();
  connection.status = action === "approve" ? "approved" : "declined";
  connection.responded_at = now;
  connection.updated_at = now;

  if (action === "approve") {
    const requester = getMockProfileById(connection.from_user_id);
    const approver = getMockProfileById(responderProfileId);
    if (requester && approver) {
      mockNotifications.push({
        id: `notif-approval-${connection.id}`,
        user_id: requester.user_id,
        type: "connection_added",
        actor_profile_id: responderProfileId,
        connection_id: connection.id,
        message: `${approver.full_name} אישר/ה את בקשת החיבור שלך`,
        read: false,
        community_id: MOCK_COMMUNITY_ID,
        created_at: now,
      } as Notification);
    }
  }

  return connection;
}

export function canSeeMockContact(viewerProfileId: string, targetProfileId: string): boolean {
  if (viewerProfileId === targetProfileId) return true;
  return getMockConnectionBetween(viewerProfileId, targetProfileId)?.status === "approved";
}

export function getMockConnectionNotes(connectionId: string, viewerProfileId: string): string | null {
  const connection = mockConnections.find((item) => item.id === connectionId);
  if (!connection) return null;
  const authorId = connection.notes_author_id || connection.from_user_id;
  return authorId === viewerProfileId ? connection.notes : null;
}

export function updateMockConnectionNotes(
  connectionId: string,
  viewerProfileId: string,
  notes: string | null,
): Connection {
  const connection = mockConnections.find((item) => item.id === connectionId);
  if (!connection) throw new Error("החיבור לא נמצא");
  const authorId = connection.notes_author_id || connection.from_user_id;
  if (authorId !== viewerProfileId) throw new Error("רק כותב ההערה יכול לערוך אותה");
  connection.notes = notes;
  connection.updated_at = new Date().toISOString();
  return connection;
}

export function getMockNotificationsForUser(userId: string): Notification[] {
  return mockNotifications.filter((n) => n.user_id === userId);
}

// Directory version (non-sensitive fields only)
export const mockProfilesDirectory = mockProfiles.map(({ id, full_name, city, occupation, role, looking_for, can_offer, avatar_url, organization }) => ({
  id, full_name, city, occupation, role, looking_for, can_offer, avatar_url, organization,
}));

export function getMockActiveCohort(): Cohort | null {
  return mockCohorts[1];
}

export function getMockUserCohorts(profileId: string): UserCohort[] {
  return mockProfileCohorts
    .filter((pc) => pc.profile_id === profileId)
    .map((pc) => ({ ...mockCohorts.find((c) => c.id === pc.cohort_id)!, is_initial: pc.is_initial, joined_at: pc.joined_at }))
    .concat([{ ...allCohort, is_initial: false, joined_at: allCohort.start_date }]);
}

export function getMockAvailableCohorts(profileId: string): Cohort[] {
  const mine = new Set(mockProfileCohorts.filter((pc) => pc.profile_id === profileId).map((pc) => pc.cohort_id));
  return mockCohorts.filter((c) => !mine.has(c.id));
}

export function getMockProfilesInCohort(cohortId: string): typeof mockProfilesDirectory {
  if (cohortId === ALL_COHORT_ID) return mockProfilesDirectory;
  const inCohort = new Set(mockProfileCohorts.filter((pc) => pc.cohort_id === cohortId).map((pc) => pc.profile_id));
  return mockProfilesDirectory.filter((p) => inCohort.has(p.id));
}

export function getMockConnectionsInCohort(cohortId: string): Connection[] {
  const visibleConnections = mockConnections.filter(isMockConnectionVisible);
  if (cohortId === ALL_COHORT_ID) return visibleConnections;
  const inCohort = new Set(mockProfileCohorts.filter((pc) => pc.cohort_id === cohortId).map((pc) => pc.profile_id));
  return visibleConnections.filter((c) => inCohort.has(c.from_user_id) && inCohort.has(c.to_user_id));
}
