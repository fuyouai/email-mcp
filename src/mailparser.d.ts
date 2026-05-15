declare module "mailparser" {
  export interface ParsedMail {
    subject?: string;
    from?: unknown;
    to?: unknown;
    cc?: unknown;
    date?: Date;
    text?: string;
    html?: string | false;
    attachments?: Array<{
      filename?: string;
      contentType?: string;
      size?: number;
    }>;
  }

  export function simpleParser(source: Buffer | string): Promise<ParsedMail>;
}
