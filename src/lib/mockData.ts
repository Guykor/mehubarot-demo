import { Profile } from "@/hooks/useProfile";
import { Tables } from "@/integrations/supabase/types";
import { Cohort, UserCohort } from "@/hooks/useCohorts";

export const MOCK_COMMUNITY_ID = "mock-community-1";

export type Connection = Tables<"connections">;
export type Notification = Tables<"notifications">;

// Mock Cohorts
export const mockCohorts: Cohort[] = [
  {
    id: "mock-cohort-1",
    name: "יום 1",
    start_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(), // 30 days ago
    end_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString(), // 15 days ago
  },
  {
    id: "mock-cohort-2",
    name: "יום 2",
    start_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(), // 14 days ago
    end_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(), // 7 days from now (active)
  },
  {
    id: "mock-cohort-3",
    name: "יום 3",
    start_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 8).toISOString(), // 8 days from now
    end_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(), // 30 days from now
  },
];

// Mock profile-cohort assignments
// Profiles 1-6 are in cohort 1 (initial)
// Profiles 7-12 are in cohort 2 (initial)
// Profiles 1-3 also opted into cohort 2
export interface MockProfileCohort {
  profile_id: string;
  cohort_id: string;
  community_id: string;
  is_initial: boolean;
  joined_at: string;
}

export const mockProfileCohorts: MockProfileCohort[] = [
  // Cohort 1 - initial members
  { profile_id: "mock-1", cohort_id: "mock-cohort-1", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[0].start_date },
  { profile_id: "mock-2", cohort_id: "mock-cohort-1", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[0].start_date },
  { profile_id: "mock-3", cohort_id: "mock-cohort-1", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[0].start_date },
  { profile_id: "mock-4", cohort_id: "mock-cohort-1", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[0].start_date },
  { profile_id: "mock-5", cohort_id: "mock-cohort-1", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[0].start_date },
  { profile_id: "mock-6", cohort_id: "mock-cohort-1", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[0].start_date },
  // Cohort 2 - initial members
  { profile_id: "mock-7", cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[1].start_date },
  { profile_id: "mock-8", cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[1].start_date },
  { profile_id: "mock-9", cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[1].start_date },
  { profile_id: "mock-10", cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[1].start_date },
  { profile_id: "mock-11", cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[1].start_date },
  { profile_id: "mock-12", cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: true, joined_at: mockCohorts[1].start_date },
  // Opt-ins: profiles 1-3 from cohort 1 also joined cohort 2
  { profile_id: "mock-1", cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: false, joined_at: new Date().toISOString() },
  { profile_id: "mock-2", cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: false, joined_at: new Date().toISOString() },
  { profile_id: "mock-3", cohort_id: "mock-cohort-2", community_id: MOCK_COMMUNITY_ID, is_initial: false, joined_at: new Date().toISOString() },
];

export const mockProfiles: Profile[] = [
  {
    id: "mock-1",
    user_id: "mock-user-1",
    full_name: "דני כהן",
    email: "dani@example.com",
    phone: "050-1234567",
    social_account: "linkedin.com/in/danicohen",
    city: "תל אביב",
    occupation: "philanthropy",
    role: "מנכ״ל",
    looking_for: "שותפויות לפרויקטים חברתיים",
    can_offer: "ייעוץ בתחום הפילנתרופיה, קשרים עם קרנות",
    avatar_url: "https://randomuser.me/api/portraits/men/1.jpg",
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-2",
    user_id: "mock-user-2",
    full_name: "מיכל לוי",
    email: "michal@example.com",
    phone: "052-9876543",
    social_account: "@michal_levi",
    city: "ירושלים",
    occupation: "cultural_center",
    role: "מנהלת תוכן",
    looking_for: "שיתופי פעולה תרבותיים",
    can_offer: "ניהול אירועים, קשרי קהילה",
    avatar_url: "https://randomuser.me/api/portraits/women/2.jpg",
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-3",
    user_id: "mock-user-3",
    full_name: "יוסי אברהם",
    email: "yossi@example.com",
    phone: "054-5551234",
    social_account: "linkedin.com/in/yossiabraham",
    city: "חיפה",
    occupation: "entrepreneurship",
    role: "מייסד",
    looking_for: "משקיעים לסטארטאפ",
    can_offer: "הדרכה בתחום היזמות, מנטורינג",
    avatar_url: "https://randomuser.me/api/portraits/men/3.jpg",
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-4",
    user_id: "mock-user-4",
    full_name: "רחל גולן",
    email: "rachel@example.com",
    phone: "053-7778888",
    social_account: "@rachel_golan_art",
    city: "באר שבע",
    occupation: "artist",
    role: "אמנית ויזואלית",
    looking_for: "הזדמנויות תצוגה",
    can_offer: "סדנאות אמנות, עיצוב ויזואלי",
    avatar_url: "https://randomuser.me/api/portraits/women/4.jpg",
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-5",
    user_id: "mock-user-5",
    full_name: "אורי שלום",
    email: "ori@example.com",
    phone: "050-1112233",
    social_account: "linkedin.com/in/orishalom",
    city: "רמת גן",
    occupation: "philanthropy",
    role: null,
    looking_for: "פרויקטים חברתיים משותפים",
    can_offer: "ניסיון בגיוס כספים",
    avatar_url: null,
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-6",
    user_id: "mock-user-6",
    full_name: "נועה ברק",
    email: "noa@example.com",
    phone: "052-3334444",
    social_account: "@noabarak",
    city: "הרצליה",
    occupation: "entrepreneurship",
    role: "סמנכ״לית פיתוח עסקי",
    looking_for: "שותפים טכנולוגיים",
    can_offer: "פיתוח עסקי, אסטרטגיה",
    avatar_url: "https://randomuser.me/api/portraits/women/6.jpg",
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-7",
    user_id: "mock-user-7",
    full_name: "עמית רוזן",
    email: "amit@example.com",
    phone: "054-6667777",
    social_account: "linkedin.com/in/amitrosen",
    city: "פתח תקווה",
    occupation: "cultural_center",
    role: "מנהל מרכז תרבות",
    looking_for: "מרצים ואמנים לאירועים",
    can_offer: "אולמות והפקה",
    avatar_url: "https://randomuser.me/api/portraits/men/7.jpg",
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-8",
    user_id: "mock-user-8",
    full_name: "שרה מזרחי",
    email: "sara@example.com",
    phone: "050-8889999",
    social_account: "@sara_mizrachi_art",
    city: "אשדוד",
    occupation: "artist",
    role: "צלמת ופסלת",
    looking_for: "גלריות לתערוכות",
    can_offer: "ציורים, פיסול, עבודות אמנות",
    avatar_url: "https://randomuser.me/api/portraits/women/8.jpg",
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-9",
    user_id: "mock-user-9",
    full_name: "דוד פרידמן",
    email: "david@example.com",
    phone: "053-1112222",
    social_account: "linkedin.com/in/davidfriedman",
    city: "נתניה",
    occupation: "other",
    role: "יועץ פיננסי",
    looking_for: "הזדמנויות השקעה",
    can_offer: "ליווי פיננסי, ייעוץ",
    avatar_url: null,
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-10",
    user_id: "mock-user-10",
    full_name: "תמר אביב",
    email: "tamar@example.com",
    phone: "052-4445555",
    social_account: "@tamaraviv",
    city: "תל אביב",
    occupation: "philanthropy",
    role: "יו״ר קרן",
    looking_for: "ארגונים חברתיים לתמיכה",
    can_offer: "תקציבים ומשאבים",
    avatar_url: "https://randomuser.me/api/portraits/women/10.jpg",
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-11",
    user_id: "mock-user-11",
    full_name: "איתן גרין",
    email: "eitan@example.com",
    phone: "054-7778889",
    social_account: "linkedin.com/in/eitangreen",
    city: "ראשון לציון",
    occupation: "entrepreneurship",
    role: "CTO",
    looking_for: "מנטורים בתחום הטכנולוגיה",
    can_offer: "ידע בבינה מלאכותית",
    avatar_url: "https://randomuser.me/api/portraits/men/11.jpg",
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
  {
    id: "mock-12",
    user_id: "mock-user-12",
    full_name: "הילה ששון",
    email: "hila@example.com",
    phone: "050-2223333",
    social_account: "@hila_sasson",
    city: "חולון",
    occupation: "cultural_center",
    role: null,
    looking_for: "תוכניות חינוכיות",
    can_offer: "חללים ליצירה, סדנאות",
    avatar_url: null,
    organization: null,
    organization_canonical: null,
    role_canonical: null,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    hidden_from_directory: false,
    terms_accepted_at: null,
  },
];

export const mockConnections: Connection[] = [
  {
    id: "conn-1",
    from_user_id: "mock-1",
    to_user_id: "mock-2",
    type: "collaborated",
    notes: "עבדנו יחד על אירוע תרבותי מוצלח",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "conn-2",
    from_user_id: "mock-1",
    to_user_id: "mock-4",
    type: "want_to_talk",
    notes: "רוצה ללמוד על עיצוב",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "conn-3",
    from_user_id: "mock-2",
    to_user_id: "mock-3",
    type: "collaborated",
    notes: "עבדנו יחד על פרויקט תרבותי",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "conn-4",
    from_user_id: "mock-3",
    to_user_id: "mock-5",
    type: "want_to_talk",
    notes: "רוצה להכיר",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "conn-5",
    from_user_id: "mock-6",
    to_user_id: "mock-7",
    type: "collaborated",
    notes: "שיתוף פעולה באירוע יזמות",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "conn-6",
    from_user_id: "mock-8",
    to_user_id: "mock-4",
    type: "talked_continue",
    notes: "דיברנו על תערוכה משותפת",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "conn-7",
    from_user_id: "mock-9",
    to_user_id: "mock-10",
    type: "want_to_talk",
    notes: "מעוניין בשותפות",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "conn-8",
    from_user_id: "mock-11",
    to_user_id: "mock-6",
    type: "collaborated",
    notes: "עבדנו על פרויקט AI יחד",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "conn-9",
    from_user_id: "mock-12",
    to_user_id: "mock-2",
    type: "talked_continue",
    notes: "נפגשנו ורוצים להמשיך",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "conn-10",
    from_user_id: "mock-1",
    to_user_id: "mock-10",
    type: "talked_continue",
    notes: "דיון על פילנתרופיה משותפת",
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const mockNotifications: Notification[] = [
  {
    id: "notif-1",
    user_id: "mock-user-1",
    type: "connection_added",
    actor_profile_id: "mock-2",
    connection_id: "conn-1",
    message: "מיכל לוי יצרה איתך חיבור",
    read: false,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(), // 5 minutes ago
  },
  {
    id: "notif-2",
    user_id: "mock-user-1",
    type: "connection_updated",
    actor_profile_id: "mock-4",
    connection_id: "conn-2",
    message: "רחל גולן עדכנה את החיבור איתך",
    read: false,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
  },
  {
    id: "notif-3",
    user_id: "mock-user-1",
    type: "connection_added",
    actor_profile_id: "mock-10",
    connection_id: "conn-10",
    message: "תמר אביב יצרה איתך חיבור",
    read: true,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
  },
  {
    id: "notif-4",
    user_id: "mock-user-1",
    type: "connection_removed",
    actor_profile_id: "mock-3",
    connection_id: null,
    message: "יוסי אברהם הסיר את החיבור איתך",
    read: true,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
  },
  {
    id: "notif-5",
    user_id: "mock-user-1",
    type: "connection_added",
    actor_profile_id: "mock-6",
    connection_id: null,
    message: "נועה ברק יצרה איתך חיבור",
    read: true,
    community_id: MOCK_COMMUNITY_ID,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), // 2 days ago
  },
];

export function isDebugMode(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("debug")?.toLowerCase() === "true";
}

// Helper to get mock profile by ID
export function getMockProfileById(id: string): Profile | undefined {
  return mockProfiles.find((p) => p.id === id);
}

// Helper to get mock connections for a user
export function getMockConnectionsForUser(profileId: string): Connection[] {
  return mockConnections.filter(
    (c) => c.from_user_id === profileId || c.to_user_id === profileId
  );
}

// Helper to get mock notifications for a user
export function getMockNotificationsForUser(userId: string): Notification[] {
  return mockNotifications.filter((n) => n.user_id === userId);
}

// Directory version (non-sensitive fields only)
export const mockProfilesDirectory = mockProfiles.map(({ id, full_name, city, occupation, role, looking_for, can_offer, avatar_url, organization }) => ({
  id,
  full_name,
  city,
  occupation,
  role,
  looking_for,
  can_offer,
  avatar_url,
  organization,
}));

// Cohort helpers
export function getMockActiveCohort(): Cohort | null {
  const now = new Date();
  return mockCohorts.find(c => {
    const start = new Date(c.start_date);
    const end = new Date(c.end_date);
    return now >= start && now <= end;
  }) || null;
}

export function getMockUserCohorts(profileId: string): UserCohort[] {
  return mockProfileCohorts
    .filter(pc => pc.profile_id === profileId)
    .map(pc => {
      const cohort = mockCohorts.find(c => c.id === pc.cohort_id)!;
      return {
        ...cohort,
        is_initial: pc.is_initial,
        joined_at: pc.joined_at,
      };
    });
}

export function getMockAvailableCohorts(profileId: string): Cohort[] {
  const userCohortIds = new Set(
    mockProfileCohorts.filter(pc => pc.profile_id === profileId).map(pc => pc.cohort_id)
  );
  const initialCohort = mockProfileCohorts.find(pc => pc.profile_id === profileId && pc.is_initial);
  if (!initialCohort) return [];
  
  const initialCohortData = mockCohorts.find(c => c.id === initialCohort.cohort_id);
  if (!initialCohortData) return [];

  return mockCohorts.filter(c => 
    !userCohortIds.has(c.id) && 
    new Date(c.start_date) > new Date(initialCohortData.start_date)
  );
}

export function getMockProfilesInCohort(cohortId: string): typeof mockProfilesDirectory {
  const profileIdsInCohort = new Set(
    mockProfileCohorts.filter(pc => pc.cohort_id === cohortId).map(pc => pc.profile_id)
  );
  return mockProfilesDirectory.filter(p => profileIdsInCohort.has(p.id));
}

export function getMockConnectionsInCohort(cohortId: string): Connection[] {
  const profileIdsInCohort = new Set(
    mockProfileCohorts.filter(pc => pc.cohort_id === cohortId).map(pc => pc.profile_id)
  );
  return mockConnections.filter(
    c => profileIdsInCohort.has(c.from_user_id) && profileIdsInCohort.has(c.to_user_id)
  );
}
