import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewUserPanel } from "@/pages/customer/CustomerRewardV2";
import { DEFAULT_REWARD_CONFIG, ME_REWARD_ALIAS, type Participant } from "@/lib/newUserReward";

const update = vi.hoisted(() => vi.fn());
vi.mock("@/lib/newUserReward", async importOriginal => ({ ...await importOriginal<typeof import("@/lib/newUserReward")>(), updateParticipant: update }));
const now = Date.UTC(2026, 11, 18);
const participant = (claims: Participant["claims"]): Participant => ({ alias: ME_REWARD_ALIAS, registeredAt: now - 86_400_000, orders: [{ id: "O1", amount: 62_000, status: "success", at: now - 1000 }], claims });
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("welcome bonus primary action", () => {
  it("shows final outcomes without claim or trade actions after expiry", () => {
    const me = participant({ first: { status: "claimed", amount: 1000, at: now } });
    const close = vi.fn();
    render(<MemoryRouter><NewUserPanel me={me} config={DEFAULT_REWARD_CONFIG} now={now + 7 * 86_400_000} onClose={close} /></MemoryRouter>);
    expect(screen.getByRole("progressbar", { name: "Final trade progress" })).toHaveAttribute("aria-valuenow", "41");
    expect(screen.getByTestId("reward-tier-first")).toHaveTextContent("Claimed");
    expect(screen.getByTestId("reward-tier-t50k")).toHaveTextContent("Expired");
    expect(screen.getByTestId("reward-tier-t150k")).toHaveTextContent("Not Qualified");
    expect(screen.queryByRole("button", { name: /Claim/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Trade now" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(close).toHaveBeenCalledOnce();
  });
  it("claims the next ready tier even when the first tier was rejected", () => {
    const me = participant({ first: { status: "rejected", amount: 1000, at: now } });
    const clock = vi.spyOn(Date, "now").mockReturnValue(now); // claims are judged at the moment of the click
    render(<MemoryRouter><NewUserPanel me={me} config={DEFAULT_REWARD_CONFIG} now={now} /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Claim 1,500" }));
    expect(update).toHaveBeenCalledWith(ME_REWARD_ALIAS, expect.any(Function));
    expect(update.mock.calls[0][1](me).claims.t50k.status).toBe("claimed");
    expect(update.mock.calls[0][1](me).claims.first.status).toBe("rejected");
    clock.mockRestore();
  });
  it("does not offer a second claim for a reward under review", () => {
    render(<MemoryRouter><NewUserPanel me={participant({ first: { status: "claimed", amount: 1000, at: now }, t50k: { status: "in_review", amount: 1500, at: now } })} config={DEFAULT_REWARD_CONFIG} now={now} /></MemoryRouter>);
    expect(screen.queryByRole("button", { name: /Claim/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Trade now" })).toHaveAttribute("href", "/customer/sell-v2");
  });
});