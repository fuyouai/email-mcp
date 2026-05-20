/**
 * 快速测试 IMAP 连接（不经过 MCP）
 * 用法: cp .env.example .env 并填写后执行 npm run test:connection
 */
import "dotenv/config";
import { loadImapConfig } from "../src/config.js";
import { listFolders, listMessages } from "../src/imap-service.js";

async function main() {
  const config = loadImapConfig();
  console.log(`连接 ${config.host}:${config.port} (secure=${config.secure})`);
  console.log(`账号: ${config.user}\n`);

  console.log("1/2 列出文件夹…");
  const folders = await listFolders(config);
  console.log(`   共 ${folders.length} 个文件夹`);
  for (const f of folders.slice(0, 8)) {
    console.log(`   - ${f.path}${f.specialUse ? ` (${f.specialUse})` : ""}`);
  }
  if (folders.length > 8) console.log(`   … 还有 ${folders.length - 8} 个`);

  console.log("\n2/2 列出 INBOX 最近 3 封…");
  const inbox = await listMessages(config, { folder: "INBOX", limit: 3 });
  console.log(`   收件箱共 ${inbox.total} 封，展示 ${inbox.messages.length} 封`);
  for (const m of inbox.messages) {
    console.log(`   [uid=${m.uid}] ${m.seen ? "已读" : "未读"} | ${m.subject}`);
    console.log(`        来自: ${m.from.join(", ") || "(未知)"}`);
  }

  console.log("\n✓ IMAP 连接测试通过");
}

main().catch((err) => {
  console.error("\n✗ 测试失败:", err instanceof Error ? err.message : err);
  console.error("\n请检查:");
  console.error("  - .env 中 MAIL_USER / MAIL_PASSWORD 是否正确");
  console.error("  - 是否已在网页邮箱开启 IMAP，并使用客户端专用密码");
  console.error("  - IMAP 是否为 host:port（企业邮: imap.exmail.qq.com:993）且 IMAP_SECURE=true");
  process.exit(1);
});
