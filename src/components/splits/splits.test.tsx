import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { runSplitAction } from "@/features/splits/actions";
import type { SplitExecution, SplitPreview } from "@/lib/api/splits";

import { RunNowButton } from "./run-now-button";
import { SplitBreakdown } from "./split-breakdown";
import { SplitHistory } from "./split-history";

vi.mock("@/features/splits/actions", () => ({ runSplitAction: vi.fn() }));

const naira = (amountMinor: string) => ({ amountMinor, currency: "NGN" });

const ready: SplitPreview = {
  available: naira("50000000"),
  blockedReason: null,
  allocations: [
    {
      ruleId: "r1",
      ruleName: "Save 20%",
      priority: 1,
      destination: { type: "wallet", id: "w1", name: "Savings" },
      requested: naira("10000000"),
      outcome: "allocate",
      skipReason: null,
    },
    {
      ruleId: "r2",
      ruleName: "Car",
      priority: 2,
      destination: { type: "wallet", id: "w2", name: "Car" },
      requested: naira("90000000"),
      outcome: "skip",
      skipReason: "insufficient_funds",
    },
  ],
  allocated: naira("10000000"),
  remaining: naira("40000000"),
};

const execution: SplitExecution = {
  id: "e1",
  trigger: "automatic",
  payCycle: "2026-12",
  status: "pending",
  salary: naira("50000000"),
  totals: {
    toWallets: naira("10000000"),
    toBeneficiaries: naira("0"),
    pending: naira("5000000"),
    remaining: naira("35000000"),
  },
  createdAt: "2026-12-11T10:00:00Z",
  completedAt: null,
  allocations: [
    {
      id: "a1",
      ruleId: "r3",
      ruleName: "Mama",
      priority: 1,
      method: "fixed",
      basisPoints: null,
      destination: { type: "beneficiary", id: "b1", name: "Mama" },
      requested: naira("5000000"),
      allocated: naira("5000000"),
      availableAtTurn: naira("50000000"),
      status: "pending",
      skipReason: null,
      transfer: {
        status: "pending",
        reference: "4f0c5d8e-2b1a-4c3d-9e8f-7a6b5c4d3e2f",
        providerReference: null,
        bankName: "Guaranty Trust Bank",
        accountNumberLast4: "6789",
        accountName: "MAMA ADA OKAFOR",
        fee: null,
        failureReason: null,
        completedAt: null,
      },
    },
  ],
};

describe("RunNowButton", () => {
  beforeEach(() => vi.mocked(runSplitAction).mockReset());

  it("is locked with the reason and next step when nothing can be split", () => {
    render(
      <RunNowButton
        preview={{
          available: null,
          blockedReason: "no_active_rules",
          allocations: [],
          allocated: null,
          remaining: null,
        }}
      />,
    );

    expect(screen.getByRole("button", { name: "Run split now" })).toBeDisabled();
    expect(screen.getByText("You have no active split rules.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Set up split rules" })).toHaveAttribute("href", "/rules");
  });

  it("reviews what will move, then runs with one key across retries", async () => {
    vi.mocked(runSplitAction).mockResolvedValue({
      status: "error",
      message: "Wait 15 minutes, then try again.",
    });
    const user = userEvent.setup();
    render(<RunNowButton preview={ready} />);

    await user.click(screen.getByRole("button", { name: "Run split now" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Review and run split",
    });
    const save = within(dialog).getByRole("row", { name: /Save 20%/ });
    expect(within(save).getByText("₦100,000.00")).toBeInTheDocument();
    expect(within(dialog).getByText(/Skipped: Not enough left/)).toBeInTheDocument();
    expect(within(dialog).getByRole("row", { name: /Stays in salary account/ })).toHaveTextContent("₦400,000.00");

    await user.click(within(dialog).getByRole("button", { name: "Run split" }));
    expect(await within(dialog).findByText("Wait 15 minutes, then try again.")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Run split" }));

    const [[first], [second]] = vi.mocked(runSplitAction).mock.calls as [[string], [string]];
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(second).toBe(first);
  });

  it("is locked when no active rule fits in what is available", () => {
    render(
      <RunNowButton
        preview={{
          ...ready,
          allocations: ready.allocations.map((allocation) => ({
            ...allocation,
            outcome: "skip" as const,
          })),
          allocated: naira("0"),
        }}
      />,
    );

    expect(screen.getByRole("button", { name: "Run split now" })).toBeDisabled();
    expect(screen.getByText(/None of your active rules fits/)).toBeInTheDocument();
  });

  it("uses a new key for each review", async () => {
    vi.mocked(runSplitAction).mockResolvedValue({
      status: "error",
      message: "Wait 15 minutes, then try again.",
    });
    const user = userEvent.setup();
    render(<RunNowButton preview={ready} />);

    await user.click(screen.getByRole("button", { name: "Run split now" }));
    let dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Run split" }));
    await within(dialog).findByText("Wait 15 minutes, then try again.");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await user.click(screen.getByRole("button", { name: "Run split now" }));
    dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Run split" }));
    expect(await within(dialog).findByText("Wait 15 minutes, then try again.")).toBeInTheDocument();

    const [[first], [second]] = vi.mocked(runSplitAction).mock.calls as [[string], [string]];
    expect(second).not.toBe(first);
  });
});

describe("SplitHistory", () => {
  it("explains the empty history", () => {
    render(<SplitHistory executions={[]} />);
    expect(screen.getByText("No splits yet")).toBeInTheDocument();
  });

  it("lists runs with their totals and a link to each", () => {
    render(<SplitHistory executions={[execution]} />);

    const row = screen.getByRole("row", { name: /2026/ });
    expect(within(row).getByText("December 2026")).toBeInTheDocument();
    expect(within(row).getByText("Salary arrived")).toBeInTheDocument();
    expect(within(row).getByText("In progress")).toBeInTheDocument();
    expect(within(row).getByRole("link")).toHaveAttribute("href", "/splits/e1");
  });
});

describe("SplitBreakdown", () => {
  it("shows each rule's transfer with only the last four account digits", () => {
    render(<SplitBreakdown execution={execution} />);

    const row = screen.getByRole("row", { name: /Mama/ });
    expect(within(row).getByText("Waiting on the bank")).toBeInTheDocument();
    expect(within(row).getByText(/Guaranty Trust Bank ending 6789/)).toBeInTheDocument();
    expect(screen.getByText("On the way to banks").nextElementSibling).toHaveTextContent("₦50,000.00");
  });
});
