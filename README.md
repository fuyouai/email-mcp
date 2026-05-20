# fuyou-email-mcp

基于 **Node.js + IMAP** 的邮件 MCP 服务器，供 Cursor 等客户端通过 MCP 协议读取邮箱（默认适配腾讯企业邮箱 `imap.exmail.qq.com`）。

## 功能

| Tool | 说明 |
|------|------|
| `list_folders` | 列出所有文件夹 |
| `list_messages` | 列出文件夹内邮件（支持仅未读） |
| `search_messages` | 按发件人、主题、日期等搜索 |
| `get_message` | 读取单封邮件正文与附件信息 |
| `send_message` | 通过 SMTP 发送邮件 |

## 环境要求

- Node.js 18+
- 已在邮箱侧开启 IMAP（腾讯企业邮见[官方帮助](http://service.rtxmail.net/help/234.html)）
- 若开启安全登录，请使用**客户端专用密码**

## 安装

```bash
npm install
npm run build
```

## 配置

复制环境变量示例并填写：

```bash
cp .env.example .env
```

| 变量 | 说明 | 默认 |
|------|------|------|
| `IMAP` | IMAP 地址 `host:port` | `imap.exmail.qq.com:993` |
| `MAIL_USER` | 邮箱账号（收信/发信共用） | 必填 |
| `MAIL_PASSWORD` | 密码或客户端专用密码 | 必填 |
| `IMAP_SECURE` | 是否 SSL | `true` |
| `MAX_BODY_CHARS` | 正文最大返回长度 | `8000` |
| `SMTP` | SMTP 地址 `host:port` | `smtp.exmail.qq.com:465` |
| `SMTP_SECURE` | 是否 SSL | `true` |
| `SMTP_USER` / `SMTP_PASSWORD` | 发信专用账号（可选，默认用 `MAIL_*`） | - |
| `SMTP_FROM` | 发件人地址 | 同发信账号 |
| `SMTP_ENABLED` | 是否允许发信 | `true` |

## 在 Cursor 中使用

在项目或用户级 `mcp.json` 中添加（路径按实际修改）：

```json
{
  "mcpServers": {
    "fuyou-email-mcp": {
      "command": "node",
      "args": ["/Users/wenchaochao/Desktop/personal-project/idear_email/dist/index.js"],
      "env": {
        "IMAP": "imap.exmail.qq.com:993",
        "MAIL_USER": "you@yourcompany.com",
        "MAIL_PASSWORD": "your_client_password",
        "IMAP_SECURE": "true",
        "SMTP": "smtp.exmail.qq.com:465",
        "SMTP_SECURE": "true",
        "SMTP_ENABLED": "true"
      }
    }
  }
}
```

### `send_message` 示例

对话中说：「给 xxx@company.com 发一封邮件，主题是…，正文是…」

或直接传参：

```json
{
  "to": "colleague@company.com",
  "subject": "会议提醒",
  "text": "明天下午 3 点开会。"
}
```

多个收件人：`"to": "a@x.com, b@x.com"` 或 `"to": ["a@x.com", "b@x.com"]`。

将 `SMTP_ENABLED` 设为 `false` 时，**不会注册** `send_message` 工具（客户端列表里看不到发信能力，读信不受影响）。

开发时也可直接用 `tsx`：

```json
{
  "mcpServers": {
    "fuyou-email-mcp": {
      "command": "npx",
      "args": ["tsx", "/Users/wenchaochao/Desktop/personal-project/idear_email/src/index.ts"],
      "env": { "...": "..." }
    }
  }
}
```

## 脚本

```bash
npm run build        # 编译 TypeScript
npm start            # 运行编译后的 MCP 服务（stdio）
npm run dev          # 开发模式（tsx）
npm run test:connection  # 测试 IMAP 连接
```

## 海外节点

海外节点可将 `IMAP` 改为 `hwimap.exmail.qq.com:993`，`SMTP` 改为 `hwsmtp.exmail.qq.com:465`。
