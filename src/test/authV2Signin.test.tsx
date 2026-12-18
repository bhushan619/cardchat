import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import CustomerAuthV2 from "@/pages/customer/CustomerAuthV2";

vi.mock("@/components/auth/Turnstile", () => ({ default: ({ onVerify }: { onVerify: (token: string) => void }) => <button onClick={() => onVerify("test-token")}>Complete verification</button> }));
vi.mock("@/lib/passkeys", () => ({ getPasskeys: () => [], isPasskeySupported: async () => false, registerPasskey: vi.fn() }));
afterEach(cleanup);

function openSignin() {
  render(<MemoryRouter initialEntries={["/customer/auth-v2?step=signin"]}><Routes>
    <Route path="/customer/auth-v2" element={<CustomerAuthV2 />} />
    <Route path="/customer/home-v2" element={<h1>Customer home</h1>} />
  </Routes></MemoryRouter>);
}

describe("V2 OTP-only sign-in", () => {
  it("requires verification then a complete four-digit code before entering Home", () => {
    openSignin();
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send code" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "jasmine@gmail.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Complete verification" }));
    fireEvent.click(screen.getByRole("button", { name: "Send code" }));
    expect(screen.getByRole("heading", { name: "Check your inbox" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Verify" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Digit 1"), { target: { value: "123" } });
    expect(screen.getByRole("button", { name: "Verify" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Digit 4"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify" }));
    expect(screen.getByRole("heading", { name: "Customer home" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Meet your alias" })).not.toBeInTheDocument();
  });

  it("returns to sign-in with the same email when changing the code destination", () => {
    openSignin();
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "jasmine@gmail.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Complete verification" }));
    fireEvent.click(screen.getByRole("button", { name: "Send code" }));
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(screen.getByRole("heading", { name: "Sign in to CardChat" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toHaveValue("jasmine@gmail.com");
  });
});