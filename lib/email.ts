// Sends mail through Resend if RESEND_API_KEY and RESEND_FROM are set; otherwise does nothing.
export async function sendEmail(to: string | null, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY, from = process.env.RESEND_FROM;
  if (!key || !from || !to) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
    });
    return r.ok;
  } catch { return false; }
}
