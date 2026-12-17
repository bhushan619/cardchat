// The editor's page list points the preview frame at another address. While that
// page is still loading, the dev server's live-update client can lose its
// connection and reload the page that is being left, which cancels the page the
// editor asked for. This guard holds such a reload while another page is on its
// way, and performs it afterwards only if the preview never left.

export const LEAVE_WINDOW_MS = 10_000;
export const RETRY_DELAY_MS = 4_000;

/** A reload is held only while a page change that began recently is still in flight. */
export function shouldHoldReload(leaveStartedAt: number | null, now: number): boolean {
  return leaveStartedAt !== null && now - leaveStartedAt >= 0 && now - leaveStartedAt < LEAVE_WINDOW_MS;
}

type NavigateEventLike = {
  navigationType?: string;
  cancelable?: boolean;
  userInitiated?: boolean;
  preventDefault: () => void;
};

type GuardWindow = {
  navigation?: Pick<EventTarget, "addEventListener" | "removeEventListener">;
  addEventListener: Window["addEventListener"];
  removeEventListener: Window["removeEventListener"];
  setTimeout: (handler: () => void, ms: number) => unknown;
  clearTimeout: (id: never) => void;
  location: { reload: () => void };
};

export function installPreviewNavigationGuard(win: GuardWindow, now: () => number = Date.now): () => void {
  const navigation = win.navigation;
  if (!navigation) return () => {};

  let leaveStartedAt: number | null = null;
  let retry: unknown;

  const onBeforeUnload = () => {
    leaveStartedAt = now();
  };

  const onNavigate = (event: Event) => {
    const nav = event as unknown as NavigateEventLike;
    if (nav.navigationType !== "reload" || nav.userInitiated || !nav.cancelable) return;
    if (!shouldHoldReload(leaveStartedAt, now())) return;
    nav.preventDefault();
    win.clearTimeout(retry as never);
    // If the other page never arrives, reload after all so the preview is not left stale.
    retry = win.setTimeout(() => {
      leaveStartedAt = null;
      win.location.reload();
    }, RETRY_DELAY_MS);
  };

  win.addEventListener("beforeunload", onBeforeUnload);
  navigation.addEventListener("navigate", onNavigate);

  return () => {
    win.clearTimeout(retry as never);
    win.removeEventListener("beforeunload", onBeforeUnload);
    navigation.removeEventListener("navigate", onNavigate);
  };
}

/** Only the editor's embedded preview needs this; the published site is never affected. */
export function installPreviewNavigationGuardInPreview(): void {
  if (!import.meta.env.DEV || typeof window === "undefined" || window.parent === window) return;
  installPreviewNavigationGuard(window as unknown as GuardWindow);
}
