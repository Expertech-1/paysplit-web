import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { changePasswordAction, forgotPasswordAction, resetPasswordAction } from "@/features/auth/actions";

import { ChangePasswordForm } from "./change-password-form";
import { ForgotPasswordForm } from "./forgot-password-form";
import { ResetPasswordForm } from "./reset-password-form";

vi.mock("@/features/auth/actions", () => ({
  changePasswordAction: vi.fn(),
  forgotPasswordAction: vi.fn(),
  resetPasswordAction: vi.fn(),
}));

const PASSWORD = "correct horse battery";

describe("password forms", () => {
  beforeEach(() => vi.clearAllMocks());

  it("asks for a reset link", async () => {
    vi.mocked(forgotPasswordAction).mockResolvedValue({ status: "success" });
    const actor = userEvent.setup();
    render(<ForgotPasswordForm />);

    await actor.type(screen.getByLabelText(/email/i), "ada@example.com");
    await actor.click(screen.getByRole("button"));

    expect(forgotPasswordAction).toHaveBeenCalledWith({ email: "ada@example.com" });
  });

  it("blocks a reset without the link's code", () => {
    render(<ResetPasswordForm />);
    expect(screen.getByText(/missing its code/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Set new password" })).toBeDisabled();
  });

  it("resets with the token when both passwords match", async () => {
    vi.mocked(resetPasswordAction).mockResolvedValue({ status: "error", message: "This link has expired." });
    const actor = userEvent.setup();
    render(<ResetPasswordForm token="t0k3n" />);

    await actor.type(screen.getByLabelText("New password"), PASSWORD);
    await actor.type(screen.getByLabelText("Confirm new password"), `${PASSWORD}!`);
    await actor.click(screen.getByRole("button", { name: "Set new password" }));
    expect(resetPasswordAction).not.toHaveBeenCalled();

    await actor.clear(screen.getByLabelText("Confirm new password"));
    await actor.type(screen.getByLabelText("Confirm new password"), PASSWORD);
    await actor.click(screen.getByRole("button", { name: "Set new password" }));

    expect(resetPasswordAction).toHaveBeenCalledWith("t0k3n", { password: PASSWORD, confirmPassword: PASSWORD });
    expect(await screen.findByText("This link has expired.")).toBeInTheDocument();
  });

  it("shows a wrong current password on its field", async () => {
    vi.mocked(changePasswordAction).mockResolvedValue({
      status: "error",
      fieldErrors: { currentPassword: "Current password is incorrect." },
    });
    const actor = userEvent.setup();
    render(<ChangePasswordForm />);

    await actor.type(screen.getByLabelText("Current password"), "old password here");
    await actor.type(screen.getByLabelText("New password"), PASSWORD);
    await actor.type(screen.getByLabelText("Confirm new password"), PASSWORD);
    await actor.click(screen.getByRole("button", { name: "Change password" }));

    expect(changePasswordAction).toHaveBeenCalledWith({
      currentPassword: "old password here",
      password: PASSWORD,
      confirmPassword: PASSWORD,
    });
    expect(await screen.findByText("Current password is incorrect.")).toBeInTheDocument();
  });
});
