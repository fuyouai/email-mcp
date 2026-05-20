export interface ImapConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  secure: boolean;
  maxBodyChars: number;
}

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
  secure: boolean;
  enabled: boolean;
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`缺少环境变量: ${name}`);
  }
  return value;
}

/** 解析 host:port，未写端口时使用 defaultPort */
export function parseHostPort(
  value: string,
  defaultPort: number,
): { host: string; port: number } {
  const trimmed = value.trim();
  const colon = trimmed.lastIndexOf(":");
  if (colon > 0) {
    const portStr = trimmed.slice(colon + 1);
    if (/^\d+$/.test(portStr)) {
      const port = Number(portStr);
      if (port >= 1 && port <= 65535) {
        return { host: trimmed.slice(0, colon), port };
      }
    }
  }
  return { host: trimmed, port: defaultPort };
}

function mailUser(): string {
  return requireEnv("MAIL_USER");
}

function mailPassword(): string {
  return requireEnv("MAIL_PASSWORD");
}

/** 是否注册 send_message 工具（SMTP_ENABLED=false 时不暴露） */
export function isSmtpEnabled(): boolean {
  return process.env.SMTP_ENABLED !== "false";
}

export function loadImapConfig(): ImapConfig {
  const endpoint = parseHostPort(
    process.env.IMAP?.trim() || "imap.exmail.qq.com:993",
    993,
  );
  return {
    host: endpoint.host,
    port: endpoint.port,
    user: mailUser(),
    password: mailPassword(),
    secure: process.env.IMAP_SECURE !== "false",
    maxBodyChars: Number(process.env.MAX_BODY_CHARS ?? "8000"),
  };
}

export function loadSmtpConfig(): SmtpConfig {
  const user = process.env.SMTP_USER?.trim() || mailUser();
  const endpoint = parseHostPort(
    process.env.SMTP?.trim() || "smtp.exmail.qq.com:465",
    465,
  );
  return {
    host: endpoint.host,
    port: endpoint.port,
    user,
    password: process.env.SMTP_PASSWORD?.trim() || mailPassword(),
    from: process.env.SMTP_FROM?.trim() || user,
    secure: process.env.SMTP_SECURE !== "false",
    enabled: process.env.SMTP_ENABLED !== "false",
  };
}
