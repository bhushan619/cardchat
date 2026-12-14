import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrowserRouter, Link, useLocation } from "react-router-dom";
import ExternalNavigationSync from "@/components/ExternalNavigationSync";

function CurrentPage() {
  const location = useLocation();
  return <><output data-testid="current-page">{location.pathname}{location.search}{location.hash}</output><Link to="/admin/orders">Orders</Link></>;
}

function mountRouter() {
  return render(<BrowserRouter><ExternalNavigationSync /><CurrentPage /></BrowserRouter>);
}

beforeEach(() => window.history.replaceState(null, "", "/admin"));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("external page navigation", () => {
  it("opens Notifications after an external history push without adding a history entry", async () => {
    mountRouter();
    const entries = window.history.length;
    act(() => window.history.pushState({ selectedPage: true }, "", "/admin/notifications"));
    await waitFor(() => expect(screen.getByTestId("current-page")).toHaveTextContent("/admin/notifications"));
    expect(window.history.length).toBe(entries + 1);
    expect(window.history.state).toEqual({ selectedPage: true });
  });

  it("opens Popups after an external history replacement, retaining query and hash", async () => {
    mountRouter();
    const entries = window.history.length;
    act(() => window.history.replaceState(null, "", "/admin/popups?view=list#new"));
    await waitFor(() => expect(screen.getByTestId("current-page")).toHaveTextContent("/admin/popups?view=list#new"));
    expect(window.history.length).toBe(entries);
  });

  it("keeps normal link navigation working without a duplicate popstate", async () => {
    mountRouter();
    const listener = vi.fn();
    window.addEventListener("popstate", listener);
    fireEvent.click(screen.getByRole("link", { name: "Orders" }));
    await waitFor(() => expect(screen.getByTestId("current-page")).toHaveTextContent("/admin/orders"));
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
    expect(listener).not.toHaveBeenCalled();
    window.removeEventListener("popstate", listener);
  });

  it("restores history methods when unmounted", () => {
    const push = window.history.pushState;
    const replace = window.history.replaceState;
    const mounted = mountRouter();
    mounted.unmount();
    expect(window.history.pushState).toBe(push);
    expect(window.history.replaceState).toBe(replace);
  });
});