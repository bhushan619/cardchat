// Session-scoped prototype data shared between open tabs of the same browser.
// Each tab keeps its own sessionStorage copy; tabs exchange values over a BroadcastChannel,
// so the data still disappears once every tab is closed.
type Message = { type: "request"; key: string } | { type: "set" | "snapshot"; key: string; value: string; at: number };

const events = new Map<string, string>();
const stampKey = (key: string) => `${key}:shared_at`;
let channel: BroadcastChannel | null | undefined;

const read = (key: string) => { try { return sessionStorage.getItem(key); } catch { return null; } };
const stamp = (key: string) => Number(read(stampKey(key)) ?? 0) || 0;

function adopt(key: string, value: string, at: number) {
  try { sessionStorage.setItem(key, value); sessionStorage.setItem(stampKey(key), String(at)); } catch { return; }
  const event = events.get(key);
  if (event) window.dispatchEvent(new Event(event));
}

/** Exported for tests: how a tab reacts to another tab's message. */
export function receiveSharedMessage(message: Message, reply: (m: Message) => void) {
  if (!message || !events.has(message.key)) return;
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
    channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("cardchat-shared-session");
    if (channel) {
      channel.onmessage = (e) => receiveSharedMessage(e.data as Message, (m) => channel?.postMessage(m));
      (channel as unknown as { unref?: () => void }).unref?.();
    }
  } catch { channel = null; }
  return channel;
}

/** Share a sessionStorage key with other tabs; `event` is the window event its readers listen to. */
export function shareSessionKey(key: string, event: string) {
  events.set(key, event);
  try { open()?.postMessage({ type: "request", key } satisfies Message); } catch { /* current tab only */ }
}

/** Call after writing the key so other open tabs pick up the change. */
export function publishSessionKey(key: string) {
  const value = read(key);
  if (value === null) return;
  const at = Date.now();
  try { sessionStorage.setItem(stampKey(key), String(at)); open()?.postMessage({ type: "set", key, value, at } satisfies Message); } catch { /* current tab only */ }
}
