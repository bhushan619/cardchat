import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import EditProfileV2 from "@/components/customer/account/EditProfileV2";
import { DEFAULT_PROFILE_V2 } from "@/lib/customerProfileV2";

afterEach(() => { cleanup(); vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });
describe("V2 profile confirmation", () => {
  it("saves edits only after the current-email code succeeds", () => {
    vi.useFakeTimers();
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    const save = vi.fn();
    render(<EditProfileV2 profile={DEFAULT_PROFILE_V2} onSave={save} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Jasmine Doe" } });
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "jasmine@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByText("Enter the 6-digit email code for johndoe@gmail.com to save your changes.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm & save" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Email verification code"), { target: { value: "12345" } });
    expect(screen.getByRole("button", { name: "Confirm & save" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Email verification code"), { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm & save" }));
    expect(save).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Email verification code"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm & save" }));
    expect(save).toHaveBeenCalledExactlyOnceWith({ name: "Jasmine Doe", email: "jasmine@example.com", whatsapp: "" });
  });
});