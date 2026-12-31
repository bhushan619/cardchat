// Session-scoped prototype data shared between open tabs of the same browser.
// Each tab keeps its own sessionStorage copy; tabs exchange values over a BroadcastChannel,
// so the data still disappears once every tab is closed and never reaches another device.
type Message =
  | { type: "hello" }
  | { type: "done" }
  | { type: "request"; key: string }
  | { type: "set" | "snapshot"; key: string; value: string; at: number };
type Share = { event?: string; onAdopt?: () => void };

const shares = new Map<string, Share>();
const stampKey = (key: string) => `${key}:shared_at`;
const LOCK = "cardchat-shared-session";
let channel: BroadcastChannel | null | undefined;
let onDone: (() => void) | undefined;

const read = (key: string) => { try { return sessionStorage.getItem(key); } catch { return null; } };
const stamp = (key: string) => Number(read(stampKey(key)) ?? 0) || 0;

function adopt(key: string, value: string, at: number) {
  try { sessionStorage.setItem(key, value); sessionStorage.setItem(stampKey(key), String(at)); } catch { return; }
  const share = shares.get(key);
  share?.onAdopt?.();
  if (share?.event) window.dispatchEvent(new Event(share.event));
}

/** Exported for tests: how a tab reacts to another tab's message. */
export function receiveSharedMessage(message: Message, reply: (m: Message) => void) {
  if (!message) return;
  if (message.type === "done") { onDone?.(); return; }
  if (message.type === "hello") {
    for (const key of shares.keys()) {
      const value = read(key);
      if (value !== null) reply({ type: "snapshot", key, value, at: stamp(key) });
    }
    reply({ type: "done" });
    return;
  }
  if (!shares.has(message.key)) return;
  if (message.type === "request") {
    const value = read(message.key);
    if (value !== null) reply({ type: "snapshot", key: message.key, value, at: stamp(message.key) });
    return;
  }
  // A live change always wins; a snapshot only replaces a missing or older copy.
  if (message.type === "set" || read(message.key) === null || message.at > stamp(message.key)) adopt(message.key, message.value, message.at);
}

function open(): BroadcastChannel | null {
  if (channel !== undefined) return channel;
  try {
    channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(LOCK);
    if (channel) {
      channel.onmessage = (e) => receiveSharedMessage(e.data as Message, (m) => channel?.postMessage(m));
      (channel as unknown as { unref?: () => void }).unref?.();
    }
  } catch { channel = null; }
  return channel;
}

/**
 * Share a sessionStorage key with other tabs. `event` is the window event its readers listen to;
 * `onAdopt` clears any in-memory copy before readers are told about another tab's value.
 */
export function shareSessionKey(key: string, event?: string, onAdopt?: () => void) {
  shares.set(key, { event, onAdopt });
  try { open()?.postMessage({ type: "request", key } satisfies Message); } catch { /* current tab only */ }
}

/** Call after a real change to the key (not when writing sample data) so other open tabs pick it up. */
export function publishSessionKey(key: string) {
  const value = read(key);
  if (value === null) return;
  const at = Date.now();
  try { sessionStorage.setItem(stampKey(key), String(at)); open()?.postMessage({ type: "set", key, value, at } satisfies Message); } catch { /* current tab only */ }
}

/**
 * Before the first render, copy what another open tab already holds, so a newly opened tab
 * starts with the same orders and records instead of fresh sample data. Returns at once when
 * this is the only tab.
 */
export async function hydrateSharedSession(timeout = 400): Promise<void> {
  const ch = open();
  if (!ch) return;
  let others = true;
  try {
    const locks = navigator.locks;
    if (locks) {
      others = !!(await locks.query()).held?.some((l) => l.name === LOCK);
      void locks.request(LOCK, { mode: "shared" }, () => new Promise(() => {}));
    }
  } catch { /* cannot tell: ask anyway */ }
  if (!others) return;
  await new Promise<void>((resolve) => {
    onDone = resolve;
    setTimeout(resolve, timeout);
    try { ch.postMessage({ type: "hello" } satisfies Message); } catch { resolve(); }
  });
  onDone = undefined;
}
