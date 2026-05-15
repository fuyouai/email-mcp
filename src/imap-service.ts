import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import type { ImapConfig } from "./config.js";

export type ImapRunner<T> = (client: ImapFlow) => Promise<T>;

function formatAddress(addr: unknown): string[] {
  if (!addr || typeof addr !== "object") return [];
  const list = Array.isArray(addr) ? addr : [addr];
  return list.flatMap((item) => {
    const value = (item as { value?: Array<{ name?: string; address?: string }> })
      .value;
    return (value ?? []).map((v) =>
      v.name ? `${v.name} <${v.address}>` : (v.address ?? ""),
    );
  });
}

function normalizeUids(result: number[] | false): number[] {
  return result === false ? [] : result;
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}\n\n…(已截断，共 ${text.length} 字符)`;
}

export function createImapClient(config: ImapConfig): ImapFlow {
  return new ImapFlow({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.password,
    },
    logger: false,
  });
}

export async function withImapClient<T>(
  config: ImapConfig,
  fn: ImapRunner<T>,
): Promise<T> {
  const client = createImapClient(config);
  try {
    await client.connect();
    return await fn(client);
  } finally {
    try {
      await client.logout();
    } catch {
      client.close();
    }
  }
}

export async function listFolders(config: ImapConfig) {
  return withImapClient(config, async (client) => {
    const folders: Array<{
      path: string;
      name: string;
      specialUse?: string;
      subscribed?: boolean;
    }> = [];

    const mailboxes = await client.list();
    for (const mailbox of mailboxes) {
      folders.push({
        path: mailbox.path,
        name: mailbox.name,
        specialUse: mailbox.specialUse,
        subscribed: mailbox.subscribed,
      });
    }

    return folders;
  });
}

export async function listMessages(
  config: ImapConfig,
  options: {
    folder?: string;
    limit?: number;
    unseenOnly?: boolean;
  },
) {
  const folder = options.folder ?? "INBOX";
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);

  return withImapClient(config, async (client) => {
    const lock = await client.getMailboxLock(folder);
    try {
      const searchQuery = options.unseenOnly ? { seen: false } : { all: true };
      const uids = normalizeUids(await client.search(searchQuery, { uid: true }));
      const recentUids = uids.slice(-limit).reverse();

      const messages: Array<{
        uid: number;
        subject: string;
        from: string[];
        to: string[];
        date?: string;
        seen: boolean;
        flagged: boolean;
      }> = [];

      if (recentUids.length === 0) {
        return { folder, total: uids.length, messages };
      }

      for await (const msg of client.fetch(
        recentUids,
        { uid: true, envelope: true, flags: true },
        { uid: true },
      )) {
        const envelope = msg.envelope;
        messages.push({
          uid: msg.uid,
          subject: envelope?.subject ?? "(无主题)",
          from: envelope?.from?.map((a) =>
            a.name ? `${a.name} <${a.address}>` : (a.address ?? ""),
          ) ?? [],
          to:
            envelope?.to?.map((a) =>
              a.name ? `${a.name} <${a.address}>` : (a.address ?? ""),
            ) ?? [],
          date: envelope?.date?.toISOString(),
          seen: msg.flags?.has("\\Seen") ?? false,
          flagged: msg.flags?.has("\\Flagged") ?? false,
        });
      }

      return { folder, total: uids.length, messages };
    } finally {
      lock.release();
    }
  });
}

export async function searchMessages(
  config: ImapConfig,
  options: {
    folder?: string;
    unseenOnly?: boolean;
    from?: string;
    subject?: string;
    since?: string;
    limit?: number;
  },
) {
  const folder = options.folder ?? "INBOX";
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);

  return withImapClient(config, async (client) => {
    const lock = await client.getMailboxLock(folder);
    try {
      const query: Record<string, unknown> = {};

      if (options.unseenOnly) query.seen = false;
      if (options.from) query.from = options.from;
      if (options.subject) query.subject = options.subject;
      if (options.since) {
        const since = new Date(options.since);
        if (Number.isNaN(since.getTime())) {
          throw new Error(`无效的 since 日期: ${options.since}`);
        }
        query.since = since;
      }

      if (Object.keys(query).length === 0) {
        query.all = true;
      }

      const uids = normalizeUids(await client.search(query, { uid: true }));
      const matchedUids = uids.slice(-limit).reverse();

      const messages: Array<{
        uid: number;
        subject: string;
        from: string[];
        date?: string;
        seen: boolean;
      }> = [];

      if (matchedUids.length === 0) {
        return { folder, matched: uids.length, messages };
      }

      for await (const msg of client.fetch(
        matchedUids,
        { uid: true, envelope: true, flags: true },
        { uid: true },
      )) {
        const envelope = msg.envelope;
        messages.push({
          uid: msg.uid,
          subject: envelope?.subject ?? "(无主题)",
          from:
            envelope?.from?.map((a) =>
              a.name ? `${a.name} <${a.address}>` : (a.address ?? ""),
            ) ?? [],
          date: envelope?.date?.toISOString(),
          seen: msg.flags?.has("\\Seen") ?? false,
        });
      }

      return { folder, matched: uids.length, messages };
    } finally {
      lock.release();
    }
  });
}

export async function getMessage(
  config: ImapConfig,
  options: { folder?: string; uid: number },
) {
  const folder = options.folder ?? "INBOX";

  return withImapClient(config, async (client) => {
    const lock = await client.getMailboxLock(folder);
    try {
      let raw: Buffer | undefined;

      for await (const msg of client.fetch(
        { uid: options.uid },
        { uid: true, source: true, envelope: true, flags: true },
        { uid: true },
      )) {
        raw = msg.source;
        if (!raw) continue;

        const parsed = await simpleParser(raw);
        const text =
          parsed.text?.trim() ||
          (typeof parsed.html === "string"
            ? parsed.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
            : "");

        const attachments = (parsed.attachments ?? []).map((att: {
          filename?: string;
          contentType?: string;
          size?: number;
        }) => ({
          filename: att.filename ?? "(未命名)",
          contentType: att.contentType,
          size: att.size,
        }));

        return {
          folder,
          uid: msg.uid,
          subject: parsed.subject ?? msg.envelope?.subject ?? "(无主题)",
          from: formatAddress(parsed.from),
          to: formatAddress(parsed.to),
          cc: formatAddress(parsed.cc),
          date: parsed.date?.toISOString(),
          seen: msg.flags?.has("\\Seen") ?? false,
          flagged: msg.flags?.has("\\Flagged") ?? false,
          text: truncate(text, config.maxBodyChars),
          attachments,
        };
      }

      throw new Error(`未找到邮件: folder=${folder}, uid=${options.uid}`);
    } finally {
      lock.release();
    }
  });
}
