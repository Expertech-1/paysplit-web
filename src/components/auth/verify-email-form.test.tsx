import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { resendVerificationAction, verifyEmailAction } from "@/features/auth/actions";

import { VerifyEmailForm } from "./verify-email-form";

vi.mock("@/features/auth/actions", () => ({ verifyEmailAction: vi.fn(), resendVerificationAction: vi.fn() }));

describe("VerifyEmailForm", () => {
  beforeEach(() => {
    vi.mocked(verifyEmailAction).mockReset();
  });

  it("does not use the token until the user confirms", async () => {
    vi.mocked(verifyEmailAction).mockResolvedValue({ status: "success" });
    render(<VerifyEmailForm token="abc" />);
    expect(verifyEmailAction).not.toHaveBeenCalled();

    await userEvent.setup().click(screen.getByRole("button", { name: "Confirm my email" }));

    expect(verifyEmailAction).toHaveBeenCalledWith("abc");
    expect(await screen.findByRole("heading", { name: "Email verified" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue to identity verification" })).toHaveAttribute("href", "/verify");
  });

  it("offers a new link when the token is rejected", async () => {
    vi.mocked(verifyEmailAction).mockResolvedValue({ status: "error", message: "This link is invalid, expired or already used." });
    vi.mocked(resendVerificationAction).mockResolvedValue({ status: "success" });
    const user = userEvent.setup();
    render(<VerifyEmailForm token="old" />);

    await user.click(screen.getByRole("button", { name: "Confirm my email" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("expired");

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Send a new link" }));

    expect(resendVerificationAction).toHaveBeenCalledWith({ email: "ada@example.com" });
    expect(await screen.findByText(/a new link is on its way/)).toBeInTheDocument();
  });

  it("explains a link without a token", () => {
    render(<VerifyEmailForm />);

    expect(screen.getByRole("alert")).toHaveTextContent("missing its code");
    expect(screen.queryByRole("button", { name: "Confirm my email" })).not.toBeInTheDocument();
  });
});
