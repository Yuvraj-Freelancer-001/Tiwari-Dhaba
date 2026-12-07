// Fire-and-forget alert to the owner whenever a new order or booking comes in.
// Never throws and never blocks the request: if nothing is configured, or a
// send fails, it logs and the order/booking still succeeds normally.
//
// Render's free tier blocks outbound SMTP ports, so the primary channels are
// HTTPS-based (they work on free hosting):
//   - Telegram bot : TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
//   - Resend email : RESEND_API_KEY + OWNER_ALERT_EMAIL (optional RESEND_FROM)

type NotifyKind = "order" | "booking";

type Details = {
  reference: string;
  customerName: string;
  phone: string;
  summary: string;
  total: string;
};

function buildText(kind: NotifyKind, d: Details) {
  return [
    kind === "order" ? "New order received" : "New room booking request",
    "",
    `Reference: ${d.reference}`,
    `Customer: ${d.customerName}`,
    `Phone: ${d.phone}`,
    `Details: ${d.summary}`,
    `Total: ${d.total}`,
    "",
    "Open the admin dashboard to act on this.",
  ].join("\n");
}

async function postJson(url: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`${url.split("?")[0]} responded ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
}

async function sendTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;
  await postJson(`https://api.telegram.org/bot${token}/sendMessage`, { chat_id: chatId, text });
  return true;
}

async function sendResend(subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.OWNER_ALERT_EMAIL;
  if (!key || !to) return false;
  await postJson(
    "https://api.resend.com/emails",
    {
      from: process.env.RESEND_FROM || "Tiwari Dhaba <onboarding@resend.dev>",
      to: [to],
      subject,
      text,
    },
    { Authorization: `Bearer ${key}` },
  );
  return true;
}

export async function notifyOwner(kind: NotifyKind, details: Details) {
  const subject =
    kind === "order"
      ? `New order ${details.reference} - Tiwari Dhaba`
      : `New room booking request ${details.reference} - Tiwari Dhaba`;
  const text = buildText(kind, details);
  const channels: Array<[string, () => Promise<boolean>]> = [
    ["telegram", () => sendTelegram(text)],
    ["resend", () => sendResend(subject, text)],
  ];
  for (const [name, send] of channels) {
    try {
      await send();
    } catch (err) {
      console.error(`[notifyOwner] ${name} alert failed:`, err);
    }
  }
}
