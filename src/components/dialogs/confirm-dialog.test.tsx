import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialog } from "./confirm-dialog";

async function confirmWith(
  onConfirm: () => Promise<{ status: "success" } | { status: "error"; message?: string }>,
  disabled = false,
) {
  const onDone = vi.fn();
  const user = userEvent.setup();
  render(
    <ConfirmDialog
      title="Remove Rent?"
      description="It goes for good."
      confirmLabel="Remove"
      pendingLabel="Removing…"
      cancelLabel="Keep"
      confirmDisabled={disabled}
      trigger={<button type="button">Open</button>}
      onConfirm={onConfirm}
      onDone={onDone}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Open" }));
  return {
    user,
    onDone,
    confirm: await screen.findByRole("button", { name: "Remove" }),
  };
}

describe("ConfirmDialog", () => {
  it("closes and reports success", async () => {
    const { user, onDone, confirm } = await confirmWith(() => Promise.resolve({ status: "success" }));
    await user.click(confirm);
    expect(onDone).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stays open with the action's error", async () => {
    const { user, onDone, confirm } = await confirmWith(() =>
      Promise.resolve({ status: "error", message: "Move the money first." }),
    );
    await user.click(confirm);
    expect(await screen.findByText("Move the money first.")).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("explains a request that got no answer, so the user can retry", async () => {
    const { user, confirm } = await confirmWith(() => Promise.reject(new TypeError("Failed to fetch")));
    await user.click(confirm);
    expect(await screen.findByText(/couldn't reach PaySplit/)).toBeInTheDocument();
    expect(confirm).toBeEnabled();
  });

  it("keeps confirm off when the action cannot succeed", async () => {
    const { confirm } = await confirmWith(() => Promise.resolve({ status: "success" }), true);
    expect(confirm).toBeDisabled();
  });
});
