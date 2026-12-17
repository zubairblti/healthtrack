import "server-only";

export function passwordMailConfig() {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.HEALTHTRACK_EMAIL_FROM;
  const site = process.env.NEXTAUTH_URL;
  if (!key || !from || !site) return null;

  const url = new URL(site);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) return null;
  return { key, from, url };
}

export async function sendPasswordLink(
  config: NonNullable<ReturnType<typeof passwordMailConfig>>,
  recipient: string,
  token: string,
) {
  const link = new URL("/reset-password", config.url);
  link.hash = new URLSearchParams({ token }).toString();
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
    headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: config.from,
      to: [recipient],
      subject: "Reset your HealthTrack password",
      text: `Open this link within 30 minutes to reset your password: ${link.href}\n\nIf you did not request this, you can ignore the email.`,
    }),
  });
  if (!response.ok) throw new Error("Password email provider rejected the request");
}
