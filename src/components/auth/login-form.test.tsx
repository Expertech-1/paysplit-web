import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { loginAction } from "@/features/auth/actions";

import { LoginForm } from "./login-form";

vi.mock("@/features/auth/actions", () => ({ loginAction: vi.fn() }));

const mockedLoginAction = vi.mocked(loginAction);

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText("Email"), email);
  if (password) await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginForm", () => {
  beforeEach(() => {
    mockedLoginAction.mockReset();
  });

  it("shows field errors and does not submit when fields are empty", async () => {
    render(<LoginForm />);

    await fillAndSubmit("", "");

    expect(await screen.findByText("Enter your email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(mockedLoginAction).not.toHaveBeenCalled();
  });

  it("sends trimmed credentials and the return path to the server", async () => {
    mockedLoginAction.mockResolvedValue({ status: "success" });
    render(<LoginForm next="/dashboard" />);

    await fillAndSubmit("  ada@example.com ", "a password");

    expect(mockedLoginAction).toHaveBeenCalledWith({ email: "ada@example.com", password: "a password" }, "/dashboard");
  });

  it("announces a generic error from the server", async () => {
    mockedLoginAction.mockResolvedValue({ status: "error", message: "Email or password is incorrect." });
    render(<LoginForm />);

    await fillAndSubmit("ada@example.com", "wrong password");

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
  });

  it("lets the user show and hide the password", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    const password = screen.getByLabelText("Password");
    const toggle = screen.getByRole("button", { name: "Show password" });

    await user.click(toggle);
    expect(password).toHaveAttribute("type", "text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");

    await user.click(toggle);
    expect(password).toHaveAttribute("type", "password");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
  });
});
