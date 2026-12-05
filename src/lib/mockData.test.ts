import { afterEach, describe, expect, it } from "vitest";
import {
  ALL_COHORT_ID,
  mockConnections,
  mockNotifications,
  mockProfiles,
  canSeeMockContact,
  createMockConnectionRequest,
  getMockConnectionBetween,
  getMockConnectionNotes,
  getMockConnectionsForUser,
  getMockConnectionsInCohort,
  getMockPendingRequests,
  respondToMockConnection,
  updateMockConnectionNotes,
} from "@/lib/mockData";
import { DEMO } from "@/lib/demo";

const seededConnections = mockConnections.map((connection) => ({ ...connection }));
const seededNotifications = mockNotifications.map((notification) => ({ ...notification }));

afterEach(() => {
  mockConnections.splice(0, mockConnections.length, ...seededConnections.map((connection) => ({ ...connection })));
  mockNotifications.splice(0, mockNotifications.length, ...seededNotifications.map((notification) => ({ ...notification })));
});

function findUnrelatedProfile() {
  const profile = mockProfiles.find((item) =>
    item.id !== DEMO.profileId && !getMockConnectionBetween(DEMO.profileId, item.id));
  if (!profile) throw new Error("Expected an unrelated mock profile");
  return profile;
}

describe("demo connection requests", () => {
  it("seeds three received and two sent requests while preserving 290 approved relationships", () => {
    const pending = getMockPendingRequests(DEMO.profileId);
    expect(pending.received).toHaveLength(3);
    expect(pending.sent).toHaveLength(2);
    expect(mockConnections.slice(0, 290).every((connection) => connection.status === "approved")).toBe(true);
    expect([...pending.received, ...pending.sent].every((connection) => connection.responded_at === null)).toBe(true);
  });

  it("allows only the receiver to approve and creates exactly one requester notification", () => {
    const request = getMockPendingRequests(DEMO.profileId).received[0];
    const notificationCount = mockNotifications.length;

    const storedRequest = mockConnections.find((connection) => connection.id === request.id)!;
    expect(() => respondToMockConnection(request.id, request.from_user_id, "approve")).toThrow("רק מקבל הבקשה");
    expect(storedRequest.status).toBe("pending");

    respondToMockConnection(request.id, DEMO.profileId, "approve");
    expect(storedRequest.status).toBe("approved");
    expect(storedRequest.responded_at).not.toBeNull();
    expect(mockNotifications).toHaveLength(notificationCount + 1);
    expect(mockNotifications[mockNotifications.length - 1]).toMatchObject({
      user_id: request.profile.user_id,
      actor_profile_id: DEMO.profileId,
      connection_id: request.id,
      message: `${mockProfiles[0].full_name} אישר/ה את בקשת החיבור שלך`,
    });
  });

  it("hides declined requests everywhere and creates no notification", () => {
    const request = getMockPendingRequests(DEMO.profileId).received[1];
    const notificationCount = mockNotifications.length;

    respondToMockConnection(request.id, DEMO.profileId, "decline");

    const storedRequest = mockConnections.find((connection) => connection.id === request.id)!;
    expect(storedRequest.status).toBe("declined");
    expect(storedRequest.responded_at).not.toBeNull();
    expect(getMockConnectionsForUser(DEMO.profileId).some((connection) => connection.id === request.id)).toBe(false);
    expect(getMockConnectionsInCohort(ALL_COHORT_ID).some((connection) => connection.id === request.id)).toBe(false);
    expect(mockNotifications).toHaveLength(notificationCount);
  });

  it("prevents duplicate approved and pending requests and sends without notifying", () => {
    const approved = getMockConnectionsForUser(DEMO.profileId).find((connection) => connection.status === "approved")!;
    const approvedTarget = approved.from_user_id === DEMO.profileId ? approved.to_user_id : approved.from_user_id;
    const pendingTarget = getMockPendingRequests(DEMO.profileId).received[0].profile.id;
    const unrelated = findUnrelatedProfile();
    const notificationCount = mockNotifications.length;

    expect(() => createMockConnectionRequest(approvedTarget, "want_to_talk")).toThrow("חיבור מאושר");
    expect(() => createMockConnectionRequest(pendingTarget, "want_to_talk")).toThrow("בקשת חיבור ממתינה");

    const request = createMockConnectionRequest(unrelated.id, "talked_continue", "הערה פרטית");
    expect(request).toMatchObject({ status: "pending", responded_at: null, from_user_id: DEMO.profileId });
    expect(mockNotifications).toHaveLength(notificationCount);
    expect(() => createMockConnectionRequest(unrelated.id, "collaborated")).toThrow("בקשת חיבור ממתינה");
  });

  it("locks contact details for pending people and unlocks immediately after approval", () => {
    const request = getMockPendingRequests(DEMO.profileId).received[2];
    expect(canSeeMockContact(DEMO.profileId, request.profile.id)).toBe(false);
    expect(canSeeMockContact(DEMO.profileId, DEMO.profileId)).toBe(true);

    respondToMockConnection(request.id, DEMO.profileId, "approve");
    expect(canSeeMockContact(DEMO.profileId, request.profile.id)).toBe(true);
  });

  it("shows and edits private notes only for their author", () => {
    const unrelated = findUnrelatedProfile();
    const request = createMockConnectionRequest(unrelated.id, "want_to_talk", "רק כותב ההערה רואה אותה");

    expect(getMockConnectionNotes(request.id, DEMO.profileId)).toBe("רק כותב ההערה רואה אותה");
    expect(getMockConnectionNotes(request.id, unrelated.id)).toBeNull();
    expect(() => updateMockConnectionNotes(request.id, unrelated.id, "עריכה לא מורשית")).toThrow("רק כותב ההערה");

    updateMockConnectionNotes(request.id, DEMO.profileId, "עודכן");
    expect(getMockConnectionNotes(request.id, DEMO.profileId)).toBe("עודכן");
  });
});
