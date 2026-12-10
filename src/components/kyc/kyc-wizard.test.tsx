import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { saveProfileAction, verifyIdentityAction } from "@/features/kyc/actions";
import type { KycStatus } from "@/lib/api/kyc";

import { KycWizard } from "./kyc-wizard";

vi.mock("@/features/kyc/actions", () => ({
  saveProfileAction: vi.fn(),
  verifyIdentityAction: vi.fn(),
  checkLivenessAction: vi.fn(),
}));

const base: KycStatus = {
  status: "not_started",
  nextStep: "profile",
  country: null,
  identityNumberTypes: [],
  identity: null,
  livenessVerifiedAt: null,
  failure: null,
  approvedAt: null,
};
const atIdentity: KycStatus = { ...base, nextStep: "identity", country: "NG", identityNumberTypes: ["bvn", "nin"] };
const atLiveness: KycStatus = {
  ...atIdentity,
  status: "in_progress",
  nextStep: "liveness",
  identity: { type: "bvn", maskedNumber: "*******8239", verifiedAt: "2026-12-10T10:00:00Z" },
};
const noProfile = { country: null, phoneNumber: null };

describe("KycWizard", () => {
  beforeEach(() => {
    vi.mocked(saveProfileAction).mockReset();
    vi.mocked(verifyIdentityAction).mockReset();
  });

  it("starts at profile basics and marks it as the current step", () => {
    render(<KycWizard initialKyc={base} profile={noProfile} />);

    expect(screen.getByRole("heading", { name: "Profile basics" })).toBeInTheDocument();
    expect(screen.getByText("Profile basics", { selector: "li span" }).closest("li")).toHaveAttribute(
      "aria-current",
      "step",
    );
  });

  it("validates the phone number before saving", async () => {
    const user = userEvent.setup();
    render(<KycWizard initialKyc={base} profile={noProfile} />);

    await user.type(screen.getByLabelText("Mobile phone number"), "123");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText(/Enter a Nigerian mobile number/)).toBeInTheDocument();
    expect(saveProfileAction).not.toHaveBeenCalled();
  });

  it("moves to identity once the profile is saved", async () => {
    vi.mocked(saveProfileAction).mockResolvedValue({ status: "success", kyc: atIdentity });
    const user = userEvent.setup();
    render(<KycWizard initialKyc={base} profile={noProfile} />);

    await user.type(screen.getByLabelText("Mobile phone number"), "0803 123 4567");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(saveProfileAction).toHaveBeenCalledWith({ country: "NG", phoneNumber: "0803 123 4567" });
    expect(await screen.findByRole("heading", { name: "Verify your identity" })).toBeInTheDocument();
  });

  it("switches between BVN and NIN and sends the chosen one", async () => {
    vi.mocked(verifyIdentityAction).mockResolvedValue({ status: "success", kyc: atLiveness });
    const user = userEvent.setup();
    render(<KycWizard initialKyc={atIdentity} profile={{ country: "NG", phoneNumber: "+2348031234567" }} />);

    await user.click(screen.getByLabelText("National Identification Number (NIN)"));
    await user.type(screen.getByLabelText("Your NIN"), "12345678901");
    await user.click(screen.getByRole("button", { name: "Verify NIN" }));

    expect(verifyIdentityAction).toHaveBeenCalledWith({ idType: "nin", idNumber: "12345678901" });
    expect(await screen.findByRole("heading", { name: "Biometric liveness check" })).toBeInTheDocument();
  });

  it("shows the server's field error and next action when a check is refused", async () => {
    vi.mocked(verifyIdentityAction).mockResolvedValue({
      status: "error",
      message: "Identity verification is down for a moment. Nothing was saved; try again in a few minutes.",
    });
    const user = userEvent.setup();
    render(<KycWizard initialKyc={atIdentity} profile={{ country: "NG", phoneNumber: "+2348031234567" }} />);

    await user.type(screen.getByLabelText("Your BVN"), "22234918239");
    await user.click(screen.getByRole("button", { name: "Verify BVN" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Nothing was saved");
  });

  it("explains a failed identity check", () => {
    render(
      <KycWizard
        initialKyc={{ ...atIdentity, status: "action_required", failure: "identity_not_verified" }}
        profile={{ country: "NG", phoneNumber: "+2348031234567" }}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't verify that number");
  });

  it("shows the approved state with only the masked number", () => {
    render(
      <KycWizard
        initialKyc={{ ...atLiveness, status: "approved", nextStep: null, livenessVerifiedAt: "x", approvedAt: "x" }}
        profile={{ country: "NG", phoneNumber: "+2348031234567" }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Identity approved" })).toBeInTheDocument();
    expect(screen.getByText(/\*{7}8239/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue to dashboard" })).toHaveAttribute("href", "/dashboard");
  });
});
