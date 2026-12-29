import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import CustomerHomeV2, { RefreshCountdown } from "@/pages/customer/CustomerHomeV2";
import HomeSheets from "@/components/customer/home/HomeSheets";
import { homeRates } from "@/components/customer/home/HomeRateParts";
import { cardHasCurrency } from "@/lib/customerRateCatalog";

vi.mock("@/components/customer/CustomerLayout", () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/components/customer/home/HomeTour", () => ({ default: () => null }));

afterEach(()=>{cleanup();vi.useRealTimers();});
const availableHomeRates = homeRates.filter(r => cardHasCurrency(r.card));

describe("V2 rate selection", () => {
  it("counts down every second and restarts after one minute", () => {
    vi.useFakeTimers();
    const { unmount }=render(<RefreshCountdown />);
    expect(screen.getByRole("timer")).toHaveTextContent("Refresh in 60s");
    act(()=>vi.advanceTimersByTime(1000));
    expect(screen.getByRole("timer")).toHaveTextContent("Refresh in 59s");
    act(()=>vi.advanceTimersByTime(58_000));
    expect(screen.getByRole("timer")).toHaveTextContent("Refresh in 1s");
    act(()=>vi.advanceTimersByTime(1000));
    expect(screen.getByRole("timer")).toHaveTextContent("Refresh in 60s");
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("restores the upper card selector and keeps independent offers unchanged", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?card=all"]}><CustomerHomeV2 /></MemoryRouter>);
    const selector = screen.getByRole("button", {name: "Select Gift card"});
    expect(selector).toHaveTextContent("iTunes US");
    const offers = screen.getByRole("region", {name: "Live card offers"});
    expect(within(offers).getAllByRole("article")).toHaveLength(availableHomeRates.length);
    fireEvent.click(selector);
    expect(screen.queryByRole("radio", {name: /All Cards/})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", {name: /^Amazon US /}));
    fireEvent.click(screen.getByRole("button", {name: "Apply"}));
    expect(selector).toHaveTextContent("Amazon US");
    expect(within(offers).getAllByRole("article")).toHaveLength(availableHomeRates.length);
    fireEvent.click(screen.getByRole("button", {name: "Pin rates to chart"}));
    expect(screen.getByText("Pinned Card")).toBeInTheDocument();
    expect(within(offers).getAllByRole("article")).toHaveLength(homeRates.filter(r=>r.card === "Amazon US" && r.currency === "USD" && r.format === "Physical").length);
    fireEvent.click(selector);
    fireEvent.click(screen.getByRole("radio", {name: /^iTunes US /}));
    fireEvent.click(screen.getByRole("button", {name: "Apply"}));
    expect(within(offers).getAllByRole("article")).toHaveLength(1);
    expect(offers).toHaveTextContent("iTunes US");
    fireEvent.click(screen.getByRole("button", {name: "Pin rates to chart"}));
    expect(within(offers).getAllByRole("article")).toHaveLength(availableHomeRates.length);
  });
  it("shows every offer in independent mode and only the chart's card when pinned", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2"]}><CustomerHomeV2 /></MemoryRouter>);
    const offers = screen.getByRole("region", {name: "Live card offers"});
    expect(within(offers).getAllByRole("article")).toHaveLength(availableHomeRates.length);
    expect(screen.queryByRole("button", {name: "Filters"})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {name: "Pin rates to chart"}));
    expect(offers).toHaveTextContent("iTunes US");
    expect(within(offers).getAllByRole("article")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", {name: "Pin rates to chart"}));
    expect(within(offers).getAllByRole("article")).toHaveLength(availableHomeRates.length);
  });
  it("keeps list card and currency filters separate from the chart and restores them after unpinning", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?ratesCard=Amazon%20US&ratesCurrency=USD&sort=low&ratesAmount=1000"]}><CustomerHomeV2 /></MemoryRouter>);
    const offers=screen.getByRole("region", {name:"Live card offers"});
    const listCard=screen.getByRole("button", {name:"Filter rates by gift card"});
    const listCurrency=screen.getByRole("button", {name:"Filter rates by currency"});
    expect(screen.getByRole("button", {name:"Select Currency"})).toHaveTextContent("USD");
    expect(listCard).toHaveTextContent("Amazon US");
    expect(listCurrency).toHaveTextContent("USD");
    expect(within(offers).getAllByRole("article")).toHaveLength(homeRates.filter(r=>r.card === "Amazon US" && r.currency === "USD").length);
    fireEvent.click(screen.getByRole("button", {name:"Pin rates to chart"}));
    expect(listCard).toBeDisabled();
    expect(listCurrency).toBeDisabled();
    expect(offers).toHaveTextContent("iTunes US");
    fireEvent.click(screen.getByRole("button", {name:"Pin rates to chart"}));
    expect(listCard).toHaveTextContent("Amazon US");
    expect(listCurrency).toHaveTextContent("USD");
    expect(listCurrency).not.toBeDisabled();
  });
  it("applies list currency only on confirmation without changing the top currency", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?ratesAmount=1000"]}><CustomerHomeV2 /></MemoryRouter>);
    const filter=screen.getByRole("button", {name:"Filter rates by currency"});
    const offers=screen.getByRole("region", {name:"Live card offers"});
    expect(screen.queryByRole("button", {name:"Filter rates by face value"})).not.toBeInTheDocument();
    fireEvent.click(filter);
    fireEvent.click(screen.getByRole("radio", {name:"GBP British Pound"}));
    expect(filter).toHaveTextContent("Currency");
    fireEvent.click(screen.getByRole("button", {name:"Apply"}));
    expect(filter).toHaveTextContent("GBP");
    expect(screen.getByRole("button", {name:"Select Currency"})).toHaveTextContent("USD");
    expect(within(offers).getAllByRole("article")).toHaveLength(homeRates.filter(r=>r.currency === "GBP").length);
    fireEvent.click(filter);
    fireEvent.click(screen.getByRole("radio", {name:"All currencies Show offers in every currency"}));
    fireEvent.click(screen.getByRole("button", {name:"Apply"}));
    expect(filter).toHaveTextContent("Currency");
    expect(within(offers).getAllByRole("article")).toHaveLength(availableHomeRates.length);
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
    expect(screen.getByRole("group", { name: /iTunes US points trend/ })).toBeInTheDocument();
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
  it("shows no currency and agents when Nordstrom is selected in trends", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2?card=Nordstrom"]}><CustomerHomeV2 /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "Select Gift card" })).toHaveTextContent("Nordstrom");
    expect(screen.getByRole("button", { name: "Select Currency" })).toHaveTextContent("No currency");
    expect(screen.getByRole("button", { name: "Select Currency" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Select Card type" })).toBeDisabled();
    expect(screen.getByRole("heading", { name: "Sorry, Nordstrom is unavailable" })).toBeVisible();
    expect(screen.getByText("Contact an agent")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Sell Nordstrom Card" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Select Gift card" }));
    expect(screen.getByRole("radio", { name: "Nordstrom No currency" })).toBeInTheDocument();
  });
  it("shows the same no-currency agent state from the Live Card Rates card selector", () => {
    render(<MemoryRouter initialEntries={["/customer/home-v2"]}><CustomerHomeV2 /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Filter rates by gift card" }));
    fireEvent.click(screen.getByRole("radio", { name: "Nordstrom" }));
    expect(screen.getByRole("button", { name: "Filter rates by gift card" })).toHaveTextContent("Nordstrom");
    expect(screen.getByRole("button", { name: "Filter rates by currency" })).toHaveTextContent("No currency");
    expect(screen.getByRole("button", { name: "Filter rates by currency" })).toBeDisabled();
    expect(screen.getByRole("heading", { name: "Sorry, Nordstrom is unavailable" })).toBeVisible();
    expect(screen.getByText("Contact an agent")).toBeVisible();
    expect(screen.queryByRole("region", { name: "Live card offers" })).not.toBeInTheDocument();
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
