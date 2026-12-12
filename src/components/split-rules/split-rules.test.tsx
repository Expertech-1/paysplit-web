import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createSplitRuleAction, setSplitRuleActiveAction, updateSplitRuleAction } from "@/features/split-rules/actions";
import type { SplitRule } from "@/lib/api/split-rules";

import { SplitRulesPanel } from "./split-rules-panel";

vi.mock("@/features/split-rules/actions", () => ({
  createSplitRuleAction: vi.fn(),
  updateSplitRuleAction: vi.fn(),
  setSplitRuleActiveAction: vi.fn(),
  deleteSplitRuleAction: vi.fn(),
}));

const destinations = [
  { value: "wallet:w1", label: "Rent (Wallet)" },
  { value: "beneficiary:b1", label: "Mama (Beneficiary)" },
];

const savings: SplitRule = {
  id: "r1",
  name: "Save 20%",
  status: "draft",
  destination: { type: "wallet", id: "w1", name: "Rent", category: "rent" },
  allocation: { method: "percentage", basisPoints: 2000 },
  priority: 1,
  blockedReason: null,
  createdAt: "2026-12-11T10:00:00Z",
  updatedAt: "2026-12-11T10:00:00Z",
};

describe("SplitRulesPanel", () => {
  beforeEach(() => {
    vi.mocked(createSplitRuleAction).mockReset();
    vi.mocked(setSplitRuleActiveAction).mockReset();
  });

  it("explains the empty list and links to destinations when there are none", () => {
    render(<SplitRulesPanel rules={[]} destinations={[]} />);

    expect(screen.getByText("No split rules yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create rule" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "Add a wallet or beneficiary" })).toHaveAttribute("href", "/destinations");
  });

  it("saves a draft with the form's values", async () => {
    vi.mocked(createSplitRuleAction).mockResolvedValue({ status: "success" });
    const user = userEvent.setup();
    render(<SplitRulesPanel rules={[]} destinations={destinations} />);

    await user.click(screen.getByRole("button", { name: "Create rule" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Create split rule",
    });
    await user.type(within(dialog).getByLabelText("Rule name"), "Upkeep");
    await user.selectOptions(within(dialog).getByLabelText("Destination"), "beneficiary:b1");
    await user.selectOptions(within(dialog).getByLabelText("Allocation method"), "fixed");
    await user.type(within(dialog).getByLabelText("Amount in naira"), "50000");
    await user.selectOptions(within(dialog).getByLabelText("Priority"), "2");
    await user.click(within(dialog).getByRole("button", { name: "Save draft" }));

    expect(createSplitRuleAction).toHaveBeenCalledWith({
      name: "Upkeep",
      destination: "beneficiary:b1",
      method: "fixed",
      value: "50000",
      priority: "2",
    });
    expect(await screen.findByText("Draft rule saved.")).toBeInTheDocument();
  });

  it("offers only destinations without a rule", async () => {
    const user = userEvent.setup();
    render(<SplitRulesPanel rules={[savings]} destinations={destinations} />);

    await user.click(screen.getByRole("button", { name: "Create rule" }));
    const select = within(await screen.findByRole("dialog")).getByLabelText("Destination");
    expect(within(select).queryByRole("option", { name: "Rent (Wallet)" })).not.toBeInTheDocument();
    expect(within(select).getByRole("option", { name: "Mama (Beneficiary)" })).toBeInTheDocument();
  });

  it("shows the review before activating a draft, and the reason when activation is refused", async () => {
    vi.mocked(setSplitRuleActiveAction).mockResolvedValue({
      status: "error",
      message: "Verify your identity before activating a rule.",
    });
    const user = userEvent.setup();
    render(<SplitRulesPanel rules={[savings]} destinations={destinations} />);

    await user.click(screen.getByRole("button", { name: "Review and activate Save 20%" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Review and activate",
    });
    expect(within(dialog).getByText("20% of salary")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Activate rule" }));

    expect(setSplitRuleActiveAction).toHaveBeenCalledWith("r1", true);
    expect(await within(dialog).findByText("Verify your identity before activating a rule.")).toBeInTheDocument();
  });

  it("says why an active rule cannot move money yet", () => {
    render(
      <SplitRulesPanel
        rules={[{ ...savings, status: "active", blockedReason: "kyc_required" }]}
        destinations={destinations}
      />,
    );

    expect(screen.getByText("Waiting on identity verification.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Verify identity" })).toHaveAttribute("href", "/verify");
  });

  it("opens the edit form with the rule's current values after a save", async () => {
    vi.mocked(updateSplitRuleAction).mockResolvedValue({ status: "success" });
    const user = userEvent.setup();
    const { rerender } = render(<SplitRulesPanel rules={[savings]} destinations={destinations} />);

    await user.click(screen.getByRole("button", { name: "Edit Save 20%" }));
    let dialog = await screen.findByRole("dialog");
    const value = within(dialog).getByLabelText("Percentage");
    await user.clear(value);
    await user.type(value, "30");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    rerender(
      <SplitRulesPanel
        rules={[
          {
            ...savings,
            allocation: { method: "percentage", basisPoints: 3000 },
          },
        ]}
        destinations={destinations}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Edit Save 20%" }));
    dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Percentage")).toHaveValue("30");
  });
});
