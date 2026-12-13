import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { requestSalaryAccountAction } from "@/features/salary-account/actions";
import type { KycStatus } from "@/lib/api/kyc";
import type { SalaryAccount } from "@/lib/api/salary-account";

import { SalaryAccountCard } from "./salary-account-card";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/features/salary-account/actions", () => ({ requestSalaryAccountAction: vi.fn() }));

const identity: NonNullable<KycStatus["identity"]> = {
  type: "bvn",
  maskedNumber: "*******3604",
  verifiedAt: "2026-12-10T10:00:00.000Z",
};
const notRequested: SalaryAccount = { status: "not_requested", account: null, balance: null, recentReceipts: [] };
const active: SalaryAccount = {
  status: "active",
  account: { accountNumber: "9930000737", accountName: "PAYSPLIT/ADA OKAFOR", bankName: "Test Bank" },
  balance: { amountMinor: "50000000", currency: "NGN" },
  recentReceipts: [
    {
      id: "r1",
      amount: { amountMinor: "50000000", currency: "NGN" },
      senderName: "ACME PAYROLL LTD",
      senderBank: "Demo Bank",
      narration: "December salary",
      paidAt: "2026-12-11T12:15:46.000Z",
      origin: "collection_account",
    },
  ],
};

describe("SalaryAccountCard", () => {
  beforeEach(() => {
    refresh.mockReset();
    vi.mocked(requestSalaryAccountAction).mockReset();
  });

  it("points to identity verification before KYC", () => {
    render(<SalaryAccountCard account={notRequested} identity={null} kycApproved={false} />);

    expect(screen.getByText(/once your identity is verified/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Your BVN/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Verify your identity" })).toHaveAttribute("href", "/verify");
  });

  it("asks for the verified BVN when KYC is approved, sends it, then reloads", async () => {
    vi.mocked(requestSalaryAccountAction).mockResolvedValue({ status: "success" });
    render(<SalaryAccountCard account={notRequested} identity={identity} kycApproved />);

    const field = screen.getByLabelText("Your BVN");
    expect(field).toHaveAttribute("placeholder", "11 digits, ending in 3604");
    await userEvent.type(field, "54651333604");
    await userEvent.click(screen.getByRole("button", { name: "Get my salary account" }));

    expect(requestSalaryAccountAction).toHaveBeenCalledWith({ idType: "bvn", idNumber: "54651333604" });
    expect(refresh).toHaveBeenCalled();
    expect(field).toHaveValue("");
  });

  it("checks the number before sending it", async () => {
    render(<SalaryAccountCard account={notRequested} identity={identity} kycApproved />);

    await userEvent.type(screen.getByLabelText("Your BVN"), "123");
    await userEvent.click(screen.getByRole("button", { name: "Get my salary account" }));

    expect(requestSalaryAccountAction).not.toHaveBeenCalled();
  });

  it("shows a mismatch from the API on the field", async () => {
    vi.mocked(requestSalaryAccountAction).mockResolvedValue({
      status: "error",
      fieldErrors: { idNumber: "Enter the BVN you verified." },
    });
    render(<SalaryAccountCard account={notRequested} identity={identity} kycApproved />);

    await userEvent.type(screen.getByLabelText("Your BVN"), "11111111111");
    await userEvent.click(screen.getByRole("button", { name: "Get my salary account" }));

    expect(await screen.findByText("Enter the BVN you verified.")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("explains a failed request and keeps the button", async () => {
    vi.mocked(requestSalaryAccountAction).mockResolvedValue({ status: "error", message: "Try again later." });
    render(<SalaryAccountCard account={{ ...notRequested, status: "failed" }} identity={identity} kycApproved />);

    expect(screen.getByText(/couldn't open your salary account/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Your BVN"), "54651333604");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Try again later.")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("says the account is being opened", () => {
    render(<SalaryAccountCard account={{ ...notRequested, status: "pending" }} identity={identity} kycApproved />);
    expect(screen.getByRole("status")).toHaveTextContent(/opening your salary account/);
  });

  it("shows the balance, a masked number the owner can reveal, and receipts", async () => {
    render(<SalaryAccountCard account={active} identity={identity} kycApproved />);

    expect(screen.getByText("₦500,000.00", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("******0737")).toBeInTheDocument();
    expect(screen.queryByText("9930000737")).not.toBeInTheDocument();
    expect(screen.getByText("Test Bank")).toBeInTheDocument();
    expect(screen.getByText("ACME PAYROLL LTD")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show salary account number" }));
    expect(screen.getByText("9930000737")).toBeInTheDocument();
  });

  it("copies the account number", async () => {
    const user = userEvent.setup();
    render(<SalaryAccountCard account={active} identity={identity} kycApproved />);

    await user.click(screen.getByRole("button", { name: "Copy number" }));

    expect(await navigator.clipboard.readText()).toBe("9930000737");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
  });

  it("hides the balance on request", async () => {
    render(<SalaryAccountCard account={active} identity={identity} kycApproved />);

    await userEvent.click(screen.getByRole("button", { name: "Hide balance" }));

    expect(screen.queryByText("₦500,000.00", { selector: "p" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("balance hidden")).toBeInTheDocument();
  });

  it("says when no salary has arrived", () => {
    render(<SalaryAccountCard account={{ ...active, recentReceipts: [] }} identity={identity} kycApproved />);
    expect(screen.getByText(/No salary received yet/)).toBeInTheDocument();
  });
});
