import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import CustomerAuthV2 from "@/pages/customer/CustomerAuthV2";

vi.mock("@/components/auth/Turnstile", () => ({ default: () => null }));
vi.mock("@/lib/passkeys", () => ({
  getPasskeys: () => [], isPasskeySupported: async () => false,
  authenticateWithPasskey: vi.fn(), registerPasskey: vi.fn(),
}));

afterEach(cleanup);

function openInvite() {
  render(<MemoryRouter initialEntries={["/customer/auth-v2?step=email"]}><CustomerAuthV2 /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "jasmine@gmail.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

describe("V2 registration without the Secure your account screen", () => {
  it("skips the invite directly to PIN and returns to invite on Back", () => {
    openInvite();
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(screen.getByRole("heading", { name: "Set your Transaction PIN" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Secure your account" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Back$/ }));
    expect(screen.getByRole("heading", { name: "Got an invite code?" })).toBeInTheDocument();
  });

  it("applies a valid invite directly to PIN", () => {
    openInvite();
    fireEvent.change(screen.getByLabelText("Invite code"), { target: { value: "BDYA12" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply code" }));
    expect(screen.getByRole("heading", { name: "Set your Transaction PIN" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();
  });
});