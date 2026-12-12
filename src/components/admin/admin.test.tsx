import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createPayInAction, updateAdminProfileAction } from "@/features/admin/actions";
import type { AdminUserSummary, AuditEvent } from "@/lib/api/admin";

import { AdminProfileForm } from "./admin-profile-form";
import { AuditEventsTable } from "./audit-events-table";
import { PayInForm } from "./pay-in-form";
import { UsersTable } from "./users-table";

vi.mock("@/features/admin/actions", () => ({
  createPayInAction: vi.fn(),
  updateAdminProfileAction: vi.fn(),
}));

const UUID = /^[0-9a-f-]{36}$/;
const ada = { id: "8d5c3f8e-34a5-4b8c-9a2e-1f5d2a7c9b10", name: "Ada Obi" };

function user(overrides: Partial<AdminUserSummary>): AdminUserSummary {
  return {
    id: ada.id,
    firstName: "Ada",
    lastName: "Obi",
    email: "ada@example.com",
    emailVerified: true,
    kycStatus: "approved",
    salaryAccountStatus: "active",
    payInEligibility: { eligible: true, reason: null },
    createdAt: "2026-12-10T10:00:00Z",
    ...overrides,
  };
}

describe("PayInForm", () => {
  beforeEach(() => vi.mocked(createPayInAction).mockReset());

  async function review(amount: string) {
    const actor = userEvent.setup();
    render(<PayInForm user={ada} account="Test Bank, ending 1234" />);
    await actor.type(screen.getByLabelText("Amount in naira"), amount);
    await actor.click(screen.getByRole("button", { name: "Review pay-in" }));
    return actor;
  }

  it("asks for a valid amount before reviewing", async () => {
    await review("12.345");
    expect(await screen.findByText(/Enter an amount in naira/)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the user, account and amount, then starts the pay-in with one key", async () => {
    vi.mocked(createPayInAction).mockResolvedValue({ status: "error", message: "Payments are not set up." });
    const actor = await review("250000");

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Ada Obi")).toBeInTheDocument();
    expect(within(dialog).getByText("Test Bank, ending 1234")).toBeInTheDocument();
    expect(within(dialog).getByText("₦250,000.00")).toBeInTheDocument();

    await actor.click(within(dialog).getByRole("button", { name: "Start pay-in" }));
    expect(await within(dialog).findByText("Payments are not set up.")).toBeInTheDocument();
    await actor.click(within(dialog).getByRole("button", { name: "Start pay-in" }));

    const calls = vi.mocked(createPayInAction).mock.calls.map(([input]) => input);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toEqual({ userId: ada.id, amount: "250000", idempotencyKey: expect.stringMatching(UUID) });
    expect(calls[1]?.idempotencyKey).toBe(calls[0]?.idempotencyKey);
  });

  it("uses a new key for a corrected amount and shows amount errors on the field", async () => {
    vi.mocked(createPayInAction).mockResolvedValue({ status: "error", fieldErrors: { amount: "Too large." } });
    const actor = await review("250000");
    await actor.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Start pay-in" }));

    expect(await screen.findByText("Too large.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await actor.clear(screen.getByLabelText("Amount in naira"));
    await actor.type(screen.getByLabelText("Amount in naira"), "1000");
    await actor.click(screen.getByRole("button", { name: "Review pay-in" }));
    await actor.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Start pay-in" }));

    const [first, second] = vi.mocked(createPayInAction).mock.calls.map(([input]) => input);
    expect(second?.amount).toBe("1000");
    expect(second?.idempotencyKey).not.toBe(first?.idempotencyKey);
  });
});

describe("UsersTable", () => {
  it("lets only eligible users be chosen for a pay-in and says why the others can't", () => {
    render(
      <UsersTable
        selectForPayIn
        users={[
          user({}),
          user({
            id: "0b6f7c1e-2d3a-4e5f-8a9b-0c1d2e3f4a5b",
            firstName: "Bayo",
            kycStatus: "in_progress",
            payInEligibility: { eligible: false, reason: "kyc_not_approved" },
          }),
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: "Select Ada Obi" })).toHaveAttribute(
      "href",
      `/admin/pay-ins/new?userId=${ada.id}`,
    );
    expect(screen.queryByRole("link", { name: "Select Bayo Obi" })).not.toBeInTheDocument();
    expect(screen.getByText("Not eligible: identity verification is not approved yet.")).toBeInTheDocument();
  });
});

describe("AuditEventsTable", () => {
  it("shows metadata as text and names system actions", () => {
    const event: AuditEvent = {
      id: "e1",
      occurredAt: "2026-12-12T09:00:00Z",
      action: "admin.pay_in_started",
      actor: null,
      subjectType: "admin_pay_in",
      subjectId: "p1",
      ip: null,
      userAgent: null,
      metadata: { note: "<b>not markup</b>" },
    };
    render(<AuditEventsTable events={[event]} />);

    expect(screen.getByText("PaySplit")).toBeInTheDocument();
    expect(screen.getByText(/<b>not markup<\/b>/)).toBeInTheDocument();
    expect(document.querySelector("b")).toBeNull();
  });
});

describe("AdminProfileForm", () => {
  beforeEach(() => vi.mocked(updateAdminProfileAction).mockReset());

  it("saves the profile and shows server field errors", async () => {
    vi.mocked(updateAdminProfileAction)
      .mockResolvedValueOnce({ status: "error", fieldErrors: { phoneNumber: "Enter a valid phone number." } })
      .mockResolvedValueOnce({ status: "success" });
    const actor = userEvent.setup();
    render(<AdminProfileForm profile={{ firstName: "Dee", lastName: "Admin", phoneNumber: "080" }} />);

    await actor.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByText("Enter a valid phone number.")).toBeInTheDocument();

    await actor.clear(screen.getByLabelText("Phone number"));
    await actor.type(screen.getByLabelText("Phone number"), "08031234567");
    await actor.click(screen.getByRole("button", { name: "Save profile" }));

    expect(updateAdminProfileAction).toHaveBeenLastCalledWith({ firstName: "Dee", lastName: "Admin", phoneNumber: "08031234567" });
    expect(await screen.findByText("Your profile is saved.")).toBeInTheDocument();
  });
});
