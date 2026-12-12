import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { logoutEverywhereAction } from "@/features/auth/actions";
import { saveProfileAction } from "@/features/kyc/actions";
import { updateNotificationsAction } from "@/features/settings/actions";

import { NotificationsForm } from "./notifications-form";
import { ProfileForm } from "./profile-form";
import { SignOutEverywhere } from "./sign-out-everywhere";

vi.mock("@/features/auth/actions", () => ({ logoutEverywhereAction: vi.fn() }));
vi.mock("@/features/kyc/actions", () => ({ saveProfileAction: vi.fn() }));
vi.mock("@/features/settings/actions", () => ({ updateNotificationsAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe("settings", () => {
  beforeEach(() => vi.clearAllMocks());

  describe("profile", () => {
    it("saves a new phone number", async () => {
      vi.mocked(saveProfileAction).mockResolvedValue({ status: "success", kyc: {} as never });
      const actor = userEvent.setup();
      render(<ProfileForm defaults={{ country: "NG", phoneNumber: "+2348031234567" }} countryLocked={false} />);

      const phone = screen.getByLabelText("Mobile phone number");
      await actor.clear(phone);
      await actor.type(phone, "0903 123 4567");
      await actor.click(screen.getByRole("button", { name: "Save profile" }));

      expect(saveProfileAction).toHaveBeenCalledWith({ country: "NG", phoneNumber: "0903 123 4567" });
      expect(await screen.findByText("Your profile is saved.")).toBeInTheDocument();
    });

    it("locks the country once verification has started, and says why", () => {
      render(<ProfileForm defaults={{ country: "NG", phoneNumber: null }} countryLocked />);
      expect(screen.getByLabelText("Country")).toBeDisabled();
      expect(screen.getByLabelText("Country")).toHaveAccessibleDescription(/locked because identity verification/);
    });

    it("shows a server error on its field", async () => {
      vi.mocked(saveProfileAction).mockResolvedValue({
        status: "error",
        message: "Some details need fixing. Check the highlighted fields.",
        fieldErrors: { phoneNumber: "Enter a valid mobile number for this country." },
      });
      const actor = userEvent.setup();
      render(<ProfileForm defaults={{ country: "NG", phoneNumber: "08031234567" }} countryLocked={false} />);

      await actor.click(screen.getByRole("button", { name: "Save profile" }));

      expect(await screen.findByText("Enter a valid mobile number for this country.")).toBeInTheDocument();
    });
  });

  describe("email notifications", () => {
    it("saves only after a change", async () => {
      vi.mocked(updateNotificationsAction).mockResolvedValue({ status: "success" });
      const actor = userEvent.setup();
      render(<NotificationsForm defaults={{ activityEmails: true }} />);

      const save = screen.getByRole("button", { name: "Save preferences" });
      expect(save).toBeDisabled();
      await actor.click(screen.getByRole("switch", { name: "Salary and transfer emails" }));
      await actor.click(save);

      expect(updateNotificationsAction).toHaveBeenCalledWith({ activityEmails: false });
      expect(await screen.findByText("Your email preferences are saved.")).toBeInTheDocument();
    });

    it("explains a failure", async () => {
      vi.mocked(updateNotificationsAction).mockResolvedValue({ status: "error", message: "We couldn't reach PaySplit just now." });
      const actor = userEvent.setup();
      render(<NotificationsForm defaults={{ activityEmails: false }} />);

      await actor.click(screen.getByRole("switch"));
      await actor.click(screen.getByRole("button", { name: "Save preferences" }));

      expect(await screen.findByText("We couldn't reach PaySplit just now.")).toBeInTheDocument();
    });
  });

  describe("sign out everywhere", () => {
    it("asks for every session to end, and explains a failure", async () => {
      vi.mocked(logoutEverywhereAction).mockResolvedValue({ status: "error", message: "We couldn't reach PaySplit just now." });
      const actor = userEvent.setup();
      render(<SignOutEverywhere />);

      await actor.click(screen.getByRole("button", { name: "Sign out everywhere" }));

      expect(logoutEverywhereAction).toHaveBeenCalledOnce();
      expect(await screen.findByText("We couldn't reach PaySplit just now.")).toBeInTheDocument();
    });
  });
});
