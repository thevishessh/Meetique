import { Resend } from "resend";
import { APP_NAME } from "./config";

/**
 * Sends a plain-text email through Resend. Returns false (and logs) when email is not configured,
 * so features degrade gracefully in development.
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email skipped — RESEND_API_KEY not set] to=${to} subject="${subject}"`);
    return false;
  }
  try {
    const { error } = await new Resend(key).emails.send({ from: process.env.EMAIL_FROM || `${APP_NAME} <onboarding@resend.dev>`, to, subject, text });
    if (error) console.error("sendEmail failed", error);
    return !error;
  } catch (e) {
    console.error("sendEmail failed", e);
    return false;
  }
}

/**
 * True only when email can reach anyone: a key AND a sender on the campus's own verified domain.
 * Resend's shared test sender (onboarding@resend.dev) only delivers to the account owner,
 * so password-reset links would never reach staff; until a domain is set we say "ask the IT admin".
 */
export const emailConfigured = () => !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM && !/@resend\.dev>?\s*$/i.test(process.env.EMAIL_FROM.trim());
