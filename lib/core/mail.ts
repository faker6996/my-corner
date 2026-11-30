import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "./env";
import { logger } from "./logger";

let transporter: Transporter | null | undefined;

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = env();
  transporter = SMTP_HOST
    ? nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_PORT === 465,
        auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
      })
    : null;
  return transporter;
}

export const mailEnabled = () => getTransporter() !== null;

/** Send a plain-text email. Returns false (and logs) when SMTP is not configured or sending fails. */
export async function sendMail(options: { to: string; subject: string; text: string; replyTo?: string }): Promise<boolean> {
  const transport = getTransporter();
  if (!transport) {
    logger.warn("mail", `SMTP not configured; skipped "${options.subject}"`);
    return false;
  }
  try {
    await transport.sendMail({ from: env().SMTP_FROM ?? env().SMTP_USER, ...options });
    return true;
  } catch (error) {
    logger.error("mail", error);
    return false;
  }
}
