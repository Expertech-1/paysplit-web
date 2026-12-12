import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createWalletAction, withdrawFromWalletAction } from "@/features/wallets/actions";
import type { Wallet, WalletList } from "@/lib/api/wallets";

import { WalletsPanel } from "./wallets-panel";

vi.mock("@/features/wallets/actions", () => ({
  createWalletAction: vi.fn(),
  updateWalletAction: vi.fn(),
  deleteWalletAction: vi.fn(),
  withdrawFromWalletAction: vi.fn(),
}));

const naira = (amountMinor: string) => ({ amountMinor, currency: "NGN" });

const rent: Wallet = {
  id: "w1",
  name: "Rent",
  category: "rent",
  balance: naira("2500000"),
  target: naira("10000000"),
  targetProgressBps: 2500,
  createdAt: "2026-12-11T10:00:00Z",
  updatedAt: "2026-12-11T10:00:00Z",
};

const list = (wallets: Wallet[]): WalletList => ({
  wallets,
  totalBalance: wallets.length ? naira("2500000") : null,
});

describe("WalletsPanel", () => {
  beforeEach(() => {
    vi.mocked(createWalletAction).mockReset();
    vi.mocked(withdrawFromWalletAction).mockReset();
  });

  it("explains the empty list", () => {
    render(<WalletsPanel list={list([])} />);
    expect(screen.getByText("No wallets yet")).toBeInTheDocument();
  });

  it("shows each wallet's balance and progress towards its target", () => {
    render(<WalletsPanel list={list([rent])} />);

    const card = screen.getByRole("article", { name: "Rent" });
    expect(within(card).getAllByText("₦25,000.00").length).toBeGreaterThan(0);
    expect(
      within(card).getByRole("progressbar", {
        name: "Rent progress towards target",
      }),
    ).toHaveAttribute("aria-valuenow", "25");
  });

  it("creates a wallet with its target converted to kobo by the action", async () => {
    vi.mocked(createWalletAction).mockResolvedValue({ status: "success" });
    const user = userEvent.setup();
    render(<WalletsPanel list={list([])} />);

    await user.click(screen.getByRole("button", { name: "Create wallet" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Wallet name"), "School fees");
    await user.selectOptions(within(dialog).getByLabelText("Category"), "education");
    await user.type(within(dialog).getByLabelText("Target amount in naira (optional)"), "150000");
    await user.click(within(dialog).getByRole("button", { name: /create|save/i }));

    expect(createWalletAction).toHaveBeenCalledWith({
      name: "School fees",
      category: "education",
      target: "150000",
    });
    expect(await screen.findByText("Wallet created.")).toBeInTheDocument();
  });

  it("shows why a move to salary failed and keeps the same key on retry", async () => {
    vi.mocked(withdrawFromWalletAction).mockResolvedValue({
      status: "error",
      message: "Verify your identity before moving money.",
    });
    const user = userEvent.setup();
    render(<WalletsPanel list={list([rent])} />);

    await user.click(screen.getByRole("button", { name: "Move money out of Rent" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Amount in naira"), "5000");
    await user.click(within(dialog).getByRole("button", { name: "Move money" }));
    await user.click(within(dialog).getByRole("button", { name: "Move money" }));

    expect(await within(dialog).findByText("Verify your identity before moving money.")).toBeInTheDocument();
    const [first, second] = vi.mocked(withdrawFromWalletAction).mock.calls;
    expect(first?.[1].amount).toBe("5000");
    expect(second?.[1].idempotencyKey).toBe(first?.[1].idempotencyKey);
  });

  it("makes a new key when the user corrects the amount", async () => {
    vi.mocked(withdrawFromWalletAction).mockResolvedValue({
      status: "error",
      message: "Too much.",
    });
    const user = userEvent.setup();
    render(<WalletsPanel list={list([rent])} />);

    await user.click(screen.getByRole("button", { name: "Move money out of Rent" }));
    const dialog = await screen.findByRole("dialog");
    const amount = within(dialog).getByLabelText("Amount in naira");
    await user.type(amount, "60000");
    await user.click(within(dialog).getByRole("button", { name: "Move money" }));
    await within(dialog).findByText("Too much.");
    await user.clear(amount);
    await user.type(amount, "4000");
    await user.click(within(dialog).getByRole("button", { name: "Move money" }));

    const [first, second] = vi.mocked(withdrawFromWalletAction).mock.calls;
    expect(second?.[1].amount).toBe("4000");
    expect(second?.[1].idempotencyKey).not.toBe(first?.[1].idempotencyKey);
  });

  it("keeps Remove off while the wallet holds money", async () => {
    const user = userEvent.setup();
    render(<WalletsPanel list={list([rent])} />);

    await user.click(screen.getByRole("button", { name: "Remove Rent" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/still holds money/)).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Remove" })).toBeDisabled();
  });

  it("caps the progress bar at the target", () => {
    render(<WalletsPanel list={list([{ ...rent, targetProgressBps: 14000 }])} />);

    const bar = screen.getByRole("progressbar", {
      name: "Rent progress towards target",
    });
    expect(bar).toHaveAttribute("aria-valuenow", "100");
    expect(bar).toHaveAttribute("aria-valuetext", "140%");
  });
});
