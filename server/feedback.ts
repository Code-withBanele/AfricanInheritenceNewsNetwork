const TYPES = ["general", "editorial", "correction", "suggestion"];
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;

export interface Feedback {
  type: string;
  message: string;
  email: string | null;
}

export type FeedbackResult = { feedback: Feedback } | { error: string } | { spam: true };

export function parseFeedback(input: unknown): FeedbackResult {
  if (!input || typeof input !== "object") return { error: "Send the form as JSON." };
  const { type, message, email, website } = input as Record<string, unknown>;
  // "website" is a hidden field. People never see it, so only bots fill it in.
  if (website) return { spam: true };
  if (typeof type !== "string" || !TYPES.includes(type)) return { error: "Choose a feedback type." };
  if (typeof message !== "string" || !message.trim()) return { error: "Write a message." };
  if (message.length > 5000) return { error: "Keep your message under 5,000 characters." };
  const address = typeof email === "string" ? email.trim() : "";
  if (address && (address.length > 254 || !EMAIL.test(address))) return { error: "Check your email address." };
  return { feedback: { type, message: message.trim(), email: address || null } };
}

/** Best-effort limit per server instance. Add a host firewall rule for anything stronger. */
export function createRateLimiter() {
  const visits = new Map<string, number[]>();
  return (key: string): boolean => {
    const now = Date.now();
    const recent = (visits.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
    if (recent.length >= MAX_PER_WINDOW) return false;
    if (visits.size > 5000) visits.clear();
    visits.set(key, [...recent, now]);
    return true;
  };
}
