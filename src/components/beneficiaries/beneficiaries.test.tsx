import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createBeneficiaryAction,
  deleteBeneficiaryAction,
  lookUpAccountAction,
  updateBeneficiaryAction,
} from "@/features/beneficiaries/actions";
import type { Beneficiary } from "@/lib/api/beneficiaries";

import { BeneficiariesPanel } from "./beneficiaries-panel";

vi.mock("@/features/beneficiaries/actions", () => ({
  lookUpAccountAction: vi.fn(),
  createBeneficiaryAction: vi.fn(),
  updateBeneficiaryAction: vi.fn(),
  deleteBeneficiaryAction: vi.fn(),
}));

const banks = [
  { code: "058", name: "Guaranty Trust Bank" },
  { code: "057", name: "Zenith Bank" },
];

const mama: Beneficiary = {
  id: "b1",
  name: "Mama",
  category: "family",
  bankCode: "058",
  bankName: "Guaranty Trust Bank",
  accountNumber: "0123456789",
  accountName: "MAMA ADA OKAFOR",
  narration: "Monthly upkeep",
  createdAt: "2026-12-11T10:00:00Z",
  updatedAt: "2026-12-11T10:00:00Z",
};

async function openAddDialog() {
  const user = userEvent.setup();
  render(<BeneficiariesPanel beneficiaries={[]} banks={banks} />);
  await user.click(screen.getByRole("button", { name: "Add beneficiary" }));
  return { user, dialog: await screen.findByRole("dialog", { name: "Add beneficiary" }) };
}

describe("BeneficiariesPanel", () => {
  beforeEach(() => {
    vi.mocked(lookUpAccountAction).mockReset();
    vi.mocked(createBeneficiaryAction).mockReset();
    vi.mocked(updateBeneficiaryAction).mockReset();
    vi.mocked(deleteBeneficiaryAction).mockReset();
  });

  it("explains the empty list", () => {
    render(<BeneficiariesPanel beneficiaries={[]} banks={banks} />);
    expect(screen.getByText("No beneficiaries yet")).toBeInTheDocument();
  });

  it("lists beneficiaries with masked account numbers and a link to each", () => {
    render(<BeneficiariesPanel beneficiaries={[mama]} banks={banks} />);

    const row = screen.getByRole("row", { name: /Mama/ });
    expect(within(row).getByText("******6789")).toBeInTheDocument();
    expect(within(row).queryByText("0123456789")).not.toBeInTheDocument();
    expect(within(row).getByText("Family")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "View Mama" })).toHaveAttribute(
      "href",
      "/destinations/beneficiaries/b1",
    );
  });

  it("pauses adding when the bank list is unavailable", () => {
    render(<BeneficiariesPanel beneficiaries={[mama]} banks={null} />);

    expect(screen.getByRole("button", { name: "Add beneficiary" })).toBeDisabled();
    expect(screen.getByText(/can't load the list of banks/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Mama" })).not.toBeInTheDocument();
  });

  it("looks the account up, shows the holder, and saves", async () => {
    vi.mocked(lookUpAccountAction).mockResolvedValue({ status: "success", accountName: "MAMA ADA OKAFOR" });
    vi.mocked(createBeneficiaryAction).mockResolvedValue({ status: "success", id: "b1" });
    const { user, dialog } = await openAddDialog();

    await user.selectOptions(within(dialog).getByLabelText("Bank name"), "058");
    await user.type(within(dialog).getByLabelText("Account number (10 digits)"), "0123456789");

    expect(await within(dialog).findByText("MAMA ADA OKAFOR")).toBeInTheDocument();
    expect(lookUpAccountAction).toHaveBeenCalledOnce();
    expect(lookUpAccountAction).toHaveBeenCalledWith({ bankCode: "058", accountNumber: "0123456789" });
    expect(within(dialog).getByLabelText("Beneficiary name")).toHaveValue("MAMA ADA OKAFOR");

    await user.clear(within(dialog).getByLabelText("Beneficiary name"));
    await user.type(within(dialog).getByLabelText("Beneficiary name"), "Mama");
    await user.click(within(dialog).getByRole("button", { name: "Save beneficiary" }));

    expect(createBeneficiaryAction).toHaveBeenCalledWith({
      name: "Mama",
      category: "family",
      bankCode: "058",
      accountNumber: "0123456789",
      narration: "",
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Beneficiary saved.")).toBeInTheDocument();
  });

  it("shows why an account was not found and does not save", async () => {
    vi.mocked(lookUpAccountAction).mockResolvedValue({
      status: "error",
      message: "We couldn't find that account.",
      fieldErrors: { accountNumber: "No account with this number at the chosen bank." },
    });
    const { user, dialog } = await openAddDialog();

    await user.selectOptions(within(dialog).getByLabelText("Bank name"), "058");
    await user.type(within(dialog).getByLabelText("Account number (10 digits)"), "0000000001");
    await user.type(within(dialog).getByLabelText("Beneficiary name"), "Someone");

    expect(await within(dialog).findByText("No account with this number at the chosen bank.")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Save beneficiary" }));
    expect(createBeneficiaryAction).not.toHaveBeenCalled();
    expect(within(dialog).getByText(/confirm the account holder first/)).toBeInTheDocument();
  });

  it("recovers when the lookup request itself fails", async () => {
    vi.mocked(lookUpAccountAction)
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ status: "success", accountName: "MAMA ADA OKAFOR" });
    const { user, dialog } = await openAddDialog();
    const accountNumber = within(dialog).getByLabelText("Account number (10 digits)");

    await user.selectOptions(within(dialog).getByLabelText("Bank name"), "058");
    await user.type(accountNumber, "0123456789");
    expect(await within(dialog).findByText(/couldn't check this account/)).toBeInTheDocument();

    await user.type(accountNumber, "{Backspace}9");
    expect(await within(dialog).findByText("MAMA ADA OKAFOR")).toBeInTheDocument();
    expect(lookUpAccountAction).toHaveBeenCalledTimes(2);
  });

  it("shows the server's answer when saving fails", async () => {
    vi.mocked(lookUpAccountAction).mockResolvedValue({ status: "success", accountName: "MAMA ADA OKAFOR" });
    vi.mocked(createBeneficiaryAction).mockResolvedValue({
      status: "error",
      message: "You've already saved this bank account as a beneficiary.",
      fieldErrors: { accountNumber: "Already saved as a beneficiary." },
    });
    const { user, dialog } = await openAddDialog();

    await user.selectOptions(within(dialog).getByLabelText("Bank name"), "058");
    await user.type(within(dialog).getByLabelText("Account number (10 digits)"), "0123456789");
    await within(dialog).findByText("MAMA ADA OKAFOR");
    await user.click(within(dialog).getByRole("button", { name: "Save beneficiary" }));

    expect(await within(dialog).findByText("Already saved as a beneficiary.")).toBeInTheDocument();
    expect(within(dialog).getByText(/already saved this bank account/)).toBeInTheDocument();
  });

  it("edits without a new lookup when the account is unchanged", async () => {
    vi.mocked(updateBeneficiaryAction).mockResolvedValue({ status: "success", id: "b1" });
    const user = userEvent.setup();
    render(<BeneficiariesPanel beneficiaries={[mama]} banks={banks} />);

    await user.click(screen.getByRole("button", { name: "Edit Mama" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit beneficiary" });
    expect(within(dialog).getByText("MAMA ADA OKAFOR")).toBeInTheDocument();
    await user.selectOptions(within(dialog).getByLabelText("Category"), "bills");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(lookUpAccountAction).not.toHaveBeenCalled();
    expect(updateBeneficiaryAction).toHaveBeenCalledWith(
      "b1",
      expect.objectContaining({ category: "family" }),
      expect.objectContaining({ category: "bills", accountNumber: "0123456789" }),
    );
  });

  it("confirms before removing", async () => {
    vi.mocked(deleteBeneficiaryAction).mockResolvedValue({ status: "success" });
    const user = userEvent.setup();
    render(<BeneficiariesPanel beneficiaries={[mama]} banks={banks} />);

    await user.click(screen.getByRole("button", { name: "Remove Mama" }));
    const dialog = await screen.findByRole("dialog", { name: "Remove Mama?" });
    expect(deleteBeneficiaryAction).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    expect(deleteBeneficiaryAction).toHaveBeenCalledWith("b1");
    expect(screen.getByText("Beneficiary removed.")).toBeInTheDocument();
  });
});
