// Single switch for the public, no-login demo build.
// The whole app runs against in-memory sample data; nothing is sent to the backend.
export const DEMO = {
  enabled: true,
  profileId: "mock-1",
  userId: "mock-user-1",
  email: "demo@example.com",
  communityId: "mock-community-1",
  communitySlug: "mehubarot",
} as const;
