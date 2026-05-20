import nodemailer from "nodemailer";
import type { SmtpConfig } from "./config.js";

export interface SendMessageOptions {
  to: string[];
  subject: string;
  text?: string;
  html?: string;
  cc?: string[];
  bcc?: string[];
  replyTo?: string;
}

function assertSendingEnabled(config: SmtpConfig): void {
  if (!config.enabled) {
    throw new Error(
      "发信已禁用。请在环境变量中设置 SMTP_ENABLED=true 以启用 send_message。",
    );
  }
}

function parseAddresses(input: string): string[] {
  return input
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function normalizeAddressList(
  value: string | string[] | undefined,
): string[] | undefined {
  if (value === undefined) return undefined;
  const list = Array.isArray(value) ? value : parseAddresses(value);
  if (list.length === 0) {
    throw new Error("收件人地址不能为空");
  }
  return list;
}

export async function sendMessage(
  config: SmtpConfig,
  options: SendMessageOptions,
) {
  assertSendingEnabled(config);

  if (!options.text?.trim() && !options.html?.trim()) {
    throw new Error("text 与 html 至少填写一项");
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.password,
    },
  });

  const info = await transporter.sendMail({
    from: config.from,
    to: options.to.join(", "),
    cc: options.cc?.length ? options.cc.join(", ") : undefined,
    bcc: options.bcc?.length ? options.bcc.join(", ") : undefined,
    replyTo: options.replyTo,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });

  return {
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
    response: info.response,
  };
}
