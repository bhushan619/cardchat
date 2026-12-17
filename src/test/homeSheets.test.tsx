import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomeSheets from "@/components/customer/home/HomeSheets";
import { homeRates } from "@/components/customer/home/HomeRateParts";

afterEach(cleanup);
describe("V2 rate selection", () => {
  it("applies a currency only after Apply", () => {
    const onApply = vi.fn();
    render(<HomeSheets sheet="currency" rate={homeRates[0]} currency="USD" onClose={vi.fn()} onApply={onApply} onChat={vi.fn()} />);
    fireEvent.click(screen.getByRole("radio", { name: "EUR Euro" }));
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onApply).toHaveBeenCalledWith("EUR");
  });
  it("does not allow an offline agent to replace the selected agent", () => {
    const onChat = vi.fn();
    render(<HomeSheets sheet="agent" rate={homeRates[0]} currency="USD" onClose={vi.fn()} onApply={vi.fn()} onChat={onChat} />);
    const offline = screen.getByRole("radio", { name: "Darwin Alston Offline · back at 6 PM" });
    expect(offline).toBeDisabled();
    fireEvent.click(offline);
    fireEvent.click(screen.getByRole("button", { name: "Start Chat with Agent Shera" }));
    expect(onChat).toHaveBeenCalledWith("Agent Shera");
  });
});
