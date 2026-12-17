import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installPreviewNavigationGuard, LEAVE_WINDOW_MS, RETRY_DELAY_MS, shouldHoldReload } from "@/lib/previewNavigationGuard";

function fakePreview() {
  const navigation = new EventTarget();
  const win = new EventTarget() as EventTarget & Record<string, unknown>;
  const reload = vi.fn();
  Object.assign(win, {
    navigation,
    location: { reload },
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
    clearTimeout: (id: never) => clearTimeout(id),
  });
  const reloadEvent = (extra: Record<string, unknown> = {}) => {
    const event = new Event("navigate", { cancelable: true });
    Object.assign(event, { navigationType: "reload", userInitiated: false, ...extra });
    navigation.dispatchEvent(event);
    return event;
  };
  return { win: win as never, reload, reloadEvent, leave: () => win.dispatchEvent(new Event("beforeunload")) };
}

describe("preview page selection guard", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("holds a reload only while a page change started within the window", () => {
    expect(shouldHoldReload(null, 5_000)).toBe(false);
    expect(shouldHoldReload(1_000, 1_200)).toBe(true);
    expect(shouldHoldReload(1_000, 1_000 + LEAVE_WINDOW_MS)).toBe(false);
  });

  it("lets an ordinary reload through when no other page is loading", () => {
    const { win, reloadEvent } = fakePreview();
    installPreviewNavigationGuard(win);
    expect(reloadEvent().defaultPrevented).toBe(false);
  });

  it("stops the old page reloading while the selected page is loading", () => {
    const { win, reloadEvent, leave, reload } = fakePreview();
    installPreviewNavigationGuard(win);
    leave();
    vi.advanceTimersByTime(300);
    expect(reloadEvent().defaultPrevented).toBe(true);
    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads afterwards if the selected page never arrived, and lets that reload through", () => {
    const { win, reloadEvent, leave, reload } = fakePreview();
    installPreviewNavigationGuard(win);
    leave();
    reloadEvent();
    vi.advanceTimersByTime(RETRY_DELAY_MS);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reloadEvent().defaultPrevented).toBe(false);
  });

  it("never blocks a reload the person asked for, or other kinds of navigation", () => {
    const { win, reloadEvent, leave } = fakePreview();
    installPreviewNavigationGuard(win);
    leave();
    expect(reloadEvent({ userInitiated: true }).defaultPrevented).toBe(false);
    expect(reloadEvent({ navigationType: "push" }).defaultPrevented).toBe(false);
  });
});
