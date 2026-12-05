import nodemailer from "nodemailer";

// Fire-and-forget email alert to the owner whenever a new order or booking
// comes in. This never throws and never blocks the request/response cycle:
// if SMTP isn't configured yet, or the send fails for any reason, it just
// logs and the order/booking still succeeds normally.

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;
let triedInit = false;

function getTransporter() {
  if (triedInit) return transporter;
  triedInit = true;
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !port || !user || !pass) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return transporter;
}

type NotifyKind = "order" | "booking";

export async function notifyOwner(kind: NotifyKind, details: {
  reference: string;
  customerName: string;
  phone: string;
  summary: string;
  total: string;
}) {
  try {
    const t = getTransporter();
    const ownerEmail = process.env.OWNER_ALERT_EMAIL;
    if (!t || !ownerEmail) return; // Not configured yet; skip quietly.
    const subject =
      kind === "order"
        ? `New order ${details.reference} - Tiwari Dhaba`
        : `New room booking request ${details.reference} - Tiwari Dhaba`;
    const text = [
      kind === "order" ? "New order received." : "New room booking request received.",
      ``,
      `Reference: ${details.reference}`,
      `Customer: ${details.customerName}`,
      `Phone: ${details.phone}`,
      `Details: ${details.summary}`,
      `Total: ${details.total}`,
      ``,
      `Open the admin dashboard to confirm or act on this.`,
    ].join("\n");
    await t.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: ownerEmail,
      subject,
      text,
    });
  } catch (err) {
    // Never let a notification failure affect the order/booking flow.
    console.error("[notifyOwner] failed to send email alert:", err);
  }
}
