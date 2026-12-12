import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TransactionSummary } from "@/lib/api/transactions";

import { StatementDialog } from "./statement-dialog";
import { TransactionsTable } from "./transactions-table";

const naira = (amountMinor: string) => ({ amountMinor, currency: "NGN" });
const salaryAccount = { type: "salary_account" as const, id: null, name: "Salary account", detail: null };

const salary: TransactionSummary = {
  id: "21e40b13-2c7f-491d-9f6d-e1a53afe724b",
  type: "salary_received",
  status: "successful",
  direction: "in",
  amount: naira("50000000"),
  description: "Salary from ACME PAYROLL LTD",
  category: "salary",
  source: { type: "external", id: null, name: "ACME PAYROLL LTD", detail: "Demo Bank" },
  destination: salaryAccount,
  receiptAvailable: true,
  createdAt: "2026-12-11T10:00:00Z",
};

const payout: TransactionSummary = {
  ...salary,
  id: "f14f5650-c8c5-47ae-8caf-73de7e198d75",
  type: "beneficiary_transfer",
  status: "failed",
  direction: "out",
  amount: naira("7500000"),
  description: "Family support to Mama Ada",
  category: "family",
  source: salaryAccount,
  destination: { type: "beneficiary", id: "b1", name: "Mama Ada", detail: "Guaranty Trust Bank ••••6789" },
  receiptAvailable: false,
};

const toWallet: TransactionSummary = {
  ...salary,
  id: "3c77b231-c193-4dfc-9ac1-e5d945bf4827",
  type: "wallet_allocation",
  direction: "internal",
  amount: naira("10000000"),
  description: "Trip savings to Dec Trip Fund",
  category: "travel",
  source: salaryAccount,
  destination: { type: "wallet", id: "w1", name: "Dec Trip Fund", detail: null },
};

describe("TransactionsTable", () => {
  it("shows each transaction with its type, category, status and signed amount", () => {
    render(<TransactionsTable transactions={[salary, payout, toWallet]} />);
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(3);

    const [salaryRow, payoutRow, walletRow] = rows.map((row) => within(row));
    expect(salaryRow?.getByText("21E40B13")).toBeInTheDocument();
    expect(salaryRow?.getByRole("link", { name: "Salary from ACME PAYROLL LTD" })).toHaveAttribute(
      "href",
      "/transactions/21e40b13-2c7f-491d-9f6d-e1a53afe724b",
    );
    expect(salaryRow?.getByText("Salary")).toBeInTheDocument();
    expect(salaryRow?.getByText("Money in:", { exact: false })).toBeInTheDocument();
    expect(salaryRow?.getByText("+")).toBeInTheDocument();

    // Status and direction are words, not only colours.
    expect(payoutRow?.getByText("Failed")).toBeInTheDocument();
    expect(payoutRow?.getByText("To beneficiary")).toBeInTheDocument();
    expect(payoutRow?.getByText("Money out:", { exact: false })).toBeInTheDocument();
    expect(payoutRow?.getByText("Family")).toBeInTheDocument();

    expect(walletRow?.getByText("Moved between your accounts:", { exact: false })).toBeInTheDocument();
    expect(walletRow?.getByText("Travel")).toBeInTheDocument();
  });
});

describe("StatementDialog", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function open() {
    const user = userEvent.setup();
    render(<StatementDialog defaultPeriod={{ from: "2026-12-01", to: "2026-12-12" }} />);
    await user.click(screen.getByRole("button", { name: "Download statement" }));
    return user;
  }

  it("downloads the chosen period through a plain GET form", async () => {
    const submit = vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(() => undefined);
    const user = await open();
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText("From")).toHaveValue("2026-12-01");
    await user.selectOptions(within(dialog).getByLabelText("Format"), "csv");
    await user.click(within(dialog).getByRole("button", { name: "Download" }));

    expect(submit).toHaveBeenCalledTimes(1);
    const form = submit.mock.contexts[0] as HTMLFormElement;
    expect(form.getAttribute("action")).toBe("/transactions/statement");
    expect(form.method).toBe("get");
    expect(Object.fromEntries(new FormData(form))).toEqual({ from: "2026-12-01", to: "2026-12-12", format: "csv" });
    expect(await screen.findByRole("status")).toHaveTextContent("Your statement is downloading.");
  });

  it("explains a period that ends before it starts", async () => {
    const submit = vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(() => undefined);
    const user = await open();
    const to = screen.getByLabelText("To");
    await user.clear(to);
    await user.type(to, "2026-11-01");
    await user.click(screen.getByRole("button", { name: "Download" }));

    expect(await screen.findByText("Choose an end date on or after the start date.")).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });
});
