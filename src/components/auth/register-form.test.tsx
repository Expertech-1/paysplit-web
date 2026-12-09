import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { registerAction } from "@/features/auth/actions";

import { RegisterForm } from "./register-form";

vi.mock("@/features/auth/actions", () => ({ registerAction: vi.fn() }));

const mockedRegisterAction = vi.mocked(registerAction);

async function fillForm(overrides: Partial<Record<string, string>> = {}) {
  const values = {
    "First name": "Ada",
    "Last name": "Obi",
    "Email address": "ada@example.com",
    Password: "correct horse battery",
    "Confirm password": "correct horse battery",
    ...overrides,
  };
  const user = userEvent.setup();
  for (const [label, value] of Object.entries(values)) {
    if (value) await user.type(screen.getByLabelText(label), value);
  }
  await user.click(screen.getByRole("button", { name: "Create account" }));
}

describe("RegisterForm", () => {
  beforeEach(() => {
    mockedRegisterAction.mockReset();
  });

  it("shows the password requirements up front", () => {
    render(<RegisterForm />);

    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("Use 12 to 128 characters.");
  });

  it("blocks submission when the passwords do not match", async () => {
    render(<RegisterForm />);

    await fillForm({ "Confirm password": "something else entirely" });

    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(mockedRegisterAction).not.toHaveBeenCalled();
  });

  it("shows the check-your-email state after a successful registration", async () => {
    mockedRegisterAction.mockResolvedValue({ status: "success" });
    render(<RegisterForm />);

    await fillForm();

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("ada@example.com");
  });

  it("puts server validation messages on the matching field", async () => {
    mockedRegisterAction.mockResolvedValue({
      status: "error",
      message: "Some details need fixing. Check the highlighted fields.",
      fieldErrors: { email: "This email address can't be used." },
    });
    render(<RegisterForm />);

    await fillForm();

    expect(await screen.findByText("This email address can't be used.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Some details need fixing.");
  });
});
