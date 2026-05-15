export interface ImapConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  secure: boolean;
  maxBodyChars: number;
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`缺少环境变量: ${name}`);
  }
  return value;
}

export function loadConfig(): ImapConfig {
  return {
    host: process.env.IMAP_HOST?.trim() || "imap.exmail.qq.com",
    port: Number(process.env.IMAP_PORT ?? "993"),
    user: requireEnv("IMAP_USER"),
    password: requireEnv("IMAP_PASSWORD"),
    secure: process.env.IMAP_SECURE !== "false",
    maxBodyChars: Number(process.env.MAX_BODY_CHARS ?? "8000"),
  };
}
