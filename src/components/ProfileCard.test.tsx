import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProfileCard } from "@/components/ProfileCard";

const profile = {
  id: "mock-2",
  full_name: "משתתף לדוגמה",
  email: "participant2@example.com",
  phone: "050-5551002",
};

describe("ProfileCard contact lock", () => {
  it("keeps locked contact data out of the DOM until the connection is approved", () => {
    const { rerender } = render(
      <ProfileCard profile={profile} showContactInfo={false} connectionStatus="not_connected" />,
    );

    expect(screen.getByText("פרטי הקשר נפתחים לאחר אישור חיבור")).toBeInTheDocument();
    expect(screen.queryByText(profile.email)).not.toBeInTheDocument();
    expect(screen.queryByText(profile.phone)).not.toBeInTheDocument();

    rerender(<ProfileCard profile={profile} showContactInfo connectionStatus="connected" />);
    expect(screen.queryByText("פרטי הקשר נפתחים לאחר אישור חיבור")).not.toBeInTheDocument();
    expect(screen.getByText(profile.email)).toBeInTheDocument();
    expect(screen.getByText(profile.phone)).toBeInTheDocument();
  });
});
