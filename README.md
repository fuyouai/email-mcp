# fuyou-email-mcp

基于 **Node.js + IMAP** 的邮件 MCP 服务器，供 Cursor 等客户端通过 MCP 协议读取邮箱（默认适配腾讯企业邮箱 `imap.exmail.qq.com`）。

## 功能

| Tool | 说明 |
|------|------|
| `list_folders` | 列出所有文件夹 |
| `list_messages` | 列出文件夹内邮件（支持仅未读） |
| `search_messages` | 按发件人、主题、日期等搜索 |
| `get_message` | 读取单封邮件正文与附件信息 |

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
| `IMAP_HOST` | IMAP 主机 | `imap.exmail.qq.com` |
| `IMAP_PORT` | 端口 | `993` |
| `IMAP_USER` | 完整邮箱地址 | 必填 |
| `IMAP_PASSWORD` | 密码或客户端专用密码 | 必填 |
| `IMAP_SECURE` | 是否 SSL | `true` |
| `MAX_BODY_CHARS` | 正文最大返回长度 | `8000` |

## 在 Cursor 中使用

在项目或用户级 `mcp.json` 中添加（路径按实际修改）：

```json
{
  "mcpServers": {
    "fuyou-email-mcp": {
      "command": "node",
      "args": ["/Users/wenchaochao/Desktop/personal-project/idear_email/dist/index.js"],
      "env": {
        "IMAP_HOST": "imap.exmail.qq.com",
        "IMAP_PORT": "993",
        "IMAP_USER": "you@yourcompany.com",
        "IMAP_PASSWORD": "your_client_password",
        "IMAP_SECURE": "true"
      }
    }
  }
}
```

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

可将 `IMAP_HOST` 改为 `hwimap.exmail.qq.com`（见腾讯企业邮官方文档）。
