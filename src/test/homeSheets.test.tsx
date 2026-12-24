import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import CustomerHomeV2 from "@/pages/customer/CustomerHomeV2";
import HomeSheets from "@/components/customer/home/HomeSheets";
import RateFilterSheets from "@/components/customer/home/RateFilterSheets";
import { homeRates } from "@/components/customer/home/HomeRateParts";

vi.mock("@/components/customer/CustomerLayout", () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/components/customer/home/HomeTour", () => ({ default: () => null }));

afterEach(cleanup);
describe("V2 rate selection", () => {
  it("applies face values only on confirmation and blocks invalid custom values", () => {
    const onApply = vi.fn();
    render(<RateFilterSheets sheet="face" sort="default" onClose={vi.fn()} onApply={onApply} />);
    fireEvent.click(screen.getByRole("radio", {name: "100"}));
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", {name: "Apply filter"}));
    expect(onApply).toHaveBeenLastCalledWith("100");
    fireEvent.change(screen.getByRole("textbox", {name: "Custom face value"}), {target: {value: "0"}});
    expect(screen.getByRole("button", {name: "Apply filter"})).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", {name: "Custom face value"}), {target: {value: "123.5"}});
    fireEvent.click(screen.getByRole("button", {name: "Apply filter"}));
    expect(onApply).toHaveBeenLastCalledWith("123.5");
    fireEvent.click(screen.getByRole("radio", {name: "Any value"}));
    fireEvent.click(screen.getByRole("button", {name: "Apply filter"}));
    expect(onApply).toHaveBeenLastCalledWith("");
  });
  it("applies price sorting when the chosen direction is tapped", () => {
    const onApply = vi.fn();
    render(<RateFilterSheets sheet="sort" sort="default" onClose={vi.fn()} onApply={onApply} />);
    fireEvent.click(screen.getByRole("radio", {name: "High to low"}));
    expect(onApply).toHaveBeenLastCalledWith("high");
    fireEvent.click(screen.getByRole("radio", {name: "Low to high"}));
    expect(onApply).toHaveBeenLastCalledWith("low");
    fireEvent.click(screen.getByRole("radio", {name: "Default order"}));
    expect(onApply).toHaveBeenLastCalledWith("");
  });
  it("restores the upper card selector and keeps independent offers unchanged", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?card=all"]}><CustomerHomeV2 /></MemoryRouter>);
    const selector = screen.getByRole("button", {name: "Select Gift card"});
    expect(selector).toHaveTextContent("iTunes US");
    const offers = screen.getByRole("region", {name: "Live card offers"});
    expect(within(offers).getAllByRole("article")).toHaveLength(homeRates.length);
    fireEvent.click(selector);
    expect(screen.queryByRole("radio", {name: /All Cards/})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", {name: /^Amazon US /}));
    fireEvent.click(screen.getByRole("button", {name: "Apply"}));
    expect(selector).toHaveTextContent("Amazon US");
    expect(within(offers).getAllByRole("article")).toHaveLength(homeRates.length);
    fireEvent.click(screen.getByRole("button", {name: "Pin rates to chart"}));
    expect(screen.getByText("Linked Mode")).toBeInTheDocument();
    expect(within(offers).getAllByRole("article")).toHaveLength(homeRates.filter(r=>r.card === "Amazon US" && r.currency === "USD" && r.format === "Physical").length);
    fireEvent.click(selector);
    fireEvent.click(screen.getByRole("radio", {name: /^iTunes US /}));
    fireEvent.click(screen.getByRole("button", {name: "Apply"}));
    expect(within(offers).getAllByRole("article")).toHaveLength(1);
    expect(offers).toHaveTextContent("iTunes US");
    fireEvent.click(screen.getByRole("button", {name: "Pin rates to chart"}));
    expect(within(offers).getAllByRole("article")).toHaveLength(homeRates.length);
  });
  it("keeps independent currency filtering separate and restores it after unpinning", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?ratesCurrency=GBP&sort=low"]}><CustomerHomeV2 /></MemoryRouter>);
    const offers = screen.getByRole("region", {name: "Live card offers"});
    expect(within(offers).getAllByRole("article")).toHaveLength(homeRates.filter(r=>r.currency === "GBP").length);
    expect(screen.getByRole("button", {name: "Select Currency"})).toHaveTextContent("USD");
    fireEvent.click(screen.getByRole("button", {name: "Pin rates to chart"}));
    expect(offers).toHaveTextContent("iTunes US");
    expect(within(offers).getAllByRole("article")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", {name: "Pin rates to chart"}));
    expect(within(offers).getAllByRole("article")).toHaveLength(homeRates.filter(r=>r.currency === "GBP").length);
  });
  it("applies the independent currency draft only on confirmation", () => {
    const onApply=vi.fn();
    render(<RateFilterSheets sheet="currency" sort="default" currencies={["USD","CAD"]} onClose={vi.fn()} onApply={onApply}/>);
    fireEvent.click(screen.getByRole("radio",{name:"CAD"}));
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button",{name:"Apply filter"}));
    expect(onApply).toHaveBeenLastCalledWith("CAD");
  });
  it("only shows the two price directions for Home modes", () => {
    render(<RateFilterSheets sheet="sort" sort="default" directionsOnly onClose={vi.fn()} onApply={vi.fn()}/>);
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.queryByRole("radio",{name:"Default order"})).not.toBeInTheDocument();
  });
  it("applies a supported amount only after confirmation in the amount sheet", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?amount=100&period=90D"]}><CustomerHomeV2 /></MemoryRouter>);
    const selector = screen.getByRole("button", { name: "Card amount" });
    fireEvent.click(selector);
    expect(screen.getByRole("radio", { name: "$100" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: "$50" }));
    expect(selector).toHaveTextContent("$100");
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(selector).toHaveTextContent("$50");
    const rate = homeRates.find(r => r.card === "iTunes US" && r.currency === "USD" && r.format === "Physical")!;
    expect(screen.getByLabelText(`${(rate.rate * 50).toLocaleString("en-US")} points`)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "90D" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(selector);
    fireEvent.click(screen.getByRole("radio", { name: "$200" }));
    fireEvent.click(screen.getByRole("button", { name: "Close selection" }));
    expect(selector).toHaveTextContent("$50");
  });
  it("uses the supported selected face value for the displayed estimate", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?amount=50"]}><CustomerHomeV2 /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "Card amount" })).toHaveTextContent("$50");
    const rate = homeRates.find(r => r.card === "iTunes US" && r.currency === "USD" && r.format === "Physical")!;
    expect(screen.getByLabelText(`${(rate.rate * 50).toLocaleString("en-US")} points`)).toBeInTheDocument();
  });
  it("collapses the trend without hiding the estimate or sell action", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?amount=50"]}><CustomerHomeV2 /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Hide chart" }));
    expect(screen.getByRole("button", { name: "Show chart" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText("Price trend period")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Card amount" })).toHaveTextContent("$50");
    expect(screen.getByRole("button", { name: "Sell iTunes US Card" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show chart" }));
    expect(screen.getByLabelText("Price trend period")).toBeInTheDocument();
  });
  it("defaults Home and its card-type modal to Physical", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2"]}><CustomerHomeV2 /></MemoryRouter>);
    const selector = screen.getByRole("button", { name: "Select Card type" });
    expect(selector).toHaveTextContent("Physical");
    fireEvent.click(selector);
    expect(screen.getByRole("radio", { name: "Physical Plastic card — send a clear photo & receipt" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(selector).toHaveTextContent("Physical");
  });
  it("retains an explicitly selected E-Code in Home and the modal", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?type=E-Code"]}><CustomerHomeV2 /></MemoryRouter>);
    const selector = screen.getByRole("button", { name: "Select Card type" });
    expect(selector).toHaveTextContent("E-Code");
    fireEvent.click(selector);
    expect(screen.getByRole("radio", { name: "E-Code Digital code you type or paste in chat" })).toHaveAttribute("aria-checked", "true");
  });
  it("only offers V1-supported currencies and applies after Apply", () => {
    const onApply = vi.fn();
    render(<HomeSheets sheet="currency" rate={homeRates[0]} currency="USD" onClose={vi.fn()} onApply={onApply} onChat={vi.fn()} />);
    expect(screen.queryByRole("radio", { name: "EUR Euro" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "USD US Dollar" }));
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onApply).toHaveBeenCalledWith("USD");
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
