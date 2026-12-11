import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { KycStatus } from "@/lib/api/kyc";

import { KycStatusCard } from "./kyc-status-card";

const notStarted: KycStatus = {
  status: "not_started",
  nextStep: "profile",
  country: null,
  identityNumberTypes: [],
  identity: null,
  livenessVerifiedAt: null,
  failure: null,
  approvedAt: null,
};

describe("KycStatusCard", () => {
  it("explains what is locked and links to start", () => {
    render(<KycStatusCard kyc={notStarted} />);

    expect(screen.getByText("Not started")).toBeInTheDocument();
    expect(screen.getByText(/can't\s+receive salary/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start verification" })).toHaveAttribute("href", "/verify");
  });

  it("gives the next action when a check failed", () => {
    render(
      <KycStatusCard
        kyc={{ ...notStarted, status: "action_required", nextStep: "liveness", failure: "liveness_failed" }}
      />,
    );

    expect(screen.getByText("Action required")).toBeInTheDocument();
    expect(screen.getByText(/couldn't confirm a live selfie/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue verification" })).toBeInTheDocument();
  });

  it("shows approval with the masked number only", () => {
    render(
      <KycStatusCard
        kyc={{
          ...notStarted,
          status: "approved",
          nextStep: null,
          identity: { type: "nin", maskedNumber: "*******8901", verifiedAt: "x" },
        }}
      />,
    );

    expect(screen.getByText("Approved")).toBeInTheDocument();
    expect(screen.getByText(/NIN \*{7}8901/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
