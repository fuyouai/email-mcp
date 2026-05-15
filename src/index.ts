#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { loadConfig } from "./config.js";
import {
  getMessage,
  listFolders,
  listMessages,
  searchMessages,
} from "./imap-service.js";

function jsonResult(data: unknown): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

function errorResult(message: string): CallToolResult {
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

function runTool<T>(fn: () => Promise<T>): Promise<CallToolResult> {
  return fn()
    .then((data) => jsonResult(data))
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      return errorResult(message);
    });
}

const server = new McpServer({
  name: "fuyou-email-mcp",
  version: "1.0.0",
});

server.registerTool(
  "list_folders",
  {
    description: "列出邮箱中的所有文件夹（IMAP LIST）",
    inputSchema: {},
  },
  async () => runTool(async () => listFolders(loadConfig())),
);

server.registerTool(
  "list_messages",
  {
    description: "列出指定文件夹中的邮件（默认 INBOX，按 UID 倒序）",
    inputSchema: {
      folder: z
        .string()
        .optional()
        .describe("文件夹路径，如 INBOX"),
      limit: z
        .number()
        .int()
        .min(1)
        .max(100)
        .optional()
        .describe("返回条数，默认 20，最大 100"),
      unseen_only: z
        .boolean()
        .optional()
        .describe("仅未读邮件"),
    },
  },
  async ({ folder, limit, unseen_only }) =>
    runTool(async () =>
      listMessages(loadConfig(), {
        folder,
        limit,
        unseenOnly: unseen_only,
      }),
    ),
);

server.registerTool(
  "search_messages",
  {
    description: "按条件搜索邮件（IMAP SEARCH）",
    inputSchema: {
      folder: z.string().optional().describe("文件夹路径，默认 INBOX"),
      unseen_only: z.boolean().optional().describe("仅未读"),
      from: z.string().optional().describe("发件人包含的字符串"),
      subject: z.string().optional().describe("主题包含的字符串"),
      since: z
        .string()
        .optional()
        .describe("起始日期，ISO 8601，如 2025-01-01"),
      limit: z
        .number()
        .int()
        .min(1)
        .max(100)
        .optional()
        .describe("返回条数，默认 20"),
    },
  },
  async ({ folder, unseen_only, from, subject, since, limit }) =>
    runTool(async () =>
      searchMessages(loadConfig(), {
        folder,
        unseenOnly: unseen_only,
        from,
        subject,
        since,
        limit,
      }),
    ),
);

server.registerTool(
  "get_message",
  {
    description: "获取单封邮件的完整内容（主题、正文、附件元数据）",
    inputSchema: {
      uid: z.number().int().positive().describe("邮件 UID"),
      folder: z.string().optional().describe("文件夹路径，默认 INBOX"),
    },
  },
  async ({ uid, folder }) =>
    runTool(async () => getMessage(loadConfig(), { uid, folder })),
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("MCP 服务器启动失败:", err);
  process.exit(1);
});
