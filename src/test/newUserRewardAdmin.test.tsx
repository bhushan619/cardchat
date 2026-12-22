import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import NewUserRewardAdmin from "@/components/admin/NewUserRewardAdmin";
import { DEFAULT_REWARD_CONFIG, type RewardState } from "@/lib/newUserReward";
const now = Date.now();
const mocks = vi.hoisted(() => ({ save: vi.fn(), update: vi.fn() }));
const state: RewardState = { config: DEFAULT_REWARD_CONFIG, participants: [
  { alias: "APP001", channel: "app", registeredAt: now - 1000, suspicious: "Shared device", orders: [{ id: "O1", amount: 60_000, status: "success", at: now }], claims: { first: { status: "in_review", amount: 1000, at: now } } },
  { alias: "APP002", channel: "app", registeredAt: now - 1000, orders: [], claims: { first: { status: "claimed", amount: 1000, at: now } } },
  { alias: "WA0001", channel: "whatsapp", registeredAt: now, orders: [], claims: { first: { status: "in_review", amount: 1000, at: now } } },
] };
vi.mock("@/lib/newUserReward", async original => ({ ...await original<typeof import("@/lib/newUserReward")>(), useRewardState: () => state, saveRewardConfig: mocks.save, updateParticipant: mocks.update }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const open = (query = "", canEdit = true) => render(<MemoryRouter initialEntries={[`/admin/rewards${query}`]}><NewUserRewardAdmin canEdit={canEdit} /></MemoryRouter>);
describe("admin new-user reward presentation", () => {
  it("keeps WhatsApp participants out of claim and progress views", () => {
    open();
    expect(screen.queryByText("WA0001")).not.toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Customer Progress" }), { button: 0, ctrlKey: false });
    const table = screen.getByRole("region", { name: "User transaction progress" });
    expect(within(table).getByText("APP001")).toBeInTheDocument();
    expect(within(table).queryByText("WA0001")).not.toBeInTheDocument();
  });
  it("stages alias input until Search and resets it", () => {
    open();
    const table = screen.getByRole("region", { name: "Reward claim records" });
    fireEvent.change(screen.getByRole("textbox", { name: "Search customer alias" }), { target: { value: "APP001" } });
    expect(within(table).getByText("APP002")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Search$/ }));
    expect(within(table).queryByText("APP002")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(within(table).getByText("APP002")).toBeInTheDocument();
  });
  it("matches the selected claim status and risk filter", () => {
    open("?nurStatus=in_review&nurRisk=flagged");
    const table = screen.getByRole("region", { name: "Reward claim records" });
    expect(within(table).getByText("APP001")).toBeInTheDocument();
    expect(within(table).queryByText("APP002")).not.toBeInTheDocument();
  });
  it("applies enrollment date boundaries to progress", () => {
    open(`?nurView=progress&nurFrom=${encodeURIComponent(new Date(now).toISOString())}`);
    expect(screen.getByText("No customers found")).toBeInTheDocument();
  });
  it("retains rule validation and saves tier edits", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Edit reward tier 2" }));
    fireEvent.change(screen.getByLabelText("Reward (points)"), { target: { value: "1800" } });
    fireEvent.click(screen.getByRole("button", { name: "Save rules" }));
    expect(mocks.save).toHaveBeenCalledWith({ ...DEFAULT_REWARD_CONFIG, tiers: DEFAULT_REWARD_CONFIG.tiers.map(t => t.id === "t50k" ? { ...t, reward: 1800 } : t) });
  });
  it("keeps review and settings actions disabled without edit permission", () => {
    open("", false);
    expect(screen.getByRole("button", { name: "Edit Settings" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Approve APP001" })).toBeDisabled();
  });
});
