# 迁移快照说明（2026-11-26）

这个仓库是从旧 Oracle 服务器 `instance-20261104-1653`（138.2.51.99，即将回收）整目录导出的快照，
用来在新机器上复原「余白 · AI 互动小说」。

## 一、代码

约 45 MB，已排除 `node_modules/`、`.next/`、`tsconfig.tsbuildinfo`。
版本与旧机一致：Next.js 16 App Router + React 19 + TypeScript + Tailwind v4，数据库用内置 `node:sqlite`。

## 二、数据（`data/`）

| 文件 | 内容 | 大小 |
|---|---|---|
| `data/wutan-epub.db` | 《巫谈》素材库：`chapters` 1646 条、`passages` 6159 条 | 21 MB |
| `data/yume.db` | 站点主库：`sessions` / `messages` / `free_usage` / `meta` | 319 KB |

两个库都是用 SQLite 在线备份（`.backup`）导出的**一致快照**，导出时旧机上的服务仍在运行，
所以 WAL 里的内容已经合并进去了，直接可用，不需要 `-wal` / `-shm` 文件。

`yume.db` 导出时是空的（0 行）——旧机上还没有真实存档，新机可以直接从零开始。

## 三、环境变量

`.env.local` 已经刻意提交进这个仓库（`.gitignore` 里本来是忽略 `.env*` 的，这里用了 `git add -f`），
因为旧机一旦回收，`FREE_MODEL_API_KEY`、`APP_SECRET`、Clerk 密钥就再也拿不回来了。

包含：

- `APP_PASSWORD` / `APP_SECRET` — 站点门禁密码与 cookie 签名密钥
- `FREE_MODEL_BASE_URL` / `FREE_MODEL_NAME` / `FREE_MODEL_API_KEY` / `FREE_DAILY_TURNS` — 本站免费模型通道（SCNet）
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` — Clerk 访客登录（可选）

⚠️ **这个仓库是 private，请不要改成 public。** 如果哪天想公开代码，先把 `.env.local` 从历史里摘掉
（`git rm --cached .env.local` 只是停止跟踪，历史里还在，需要重写历史或用 `git filter-repo`）。

## 四、在新机器上跑起来

```bash
npm ci
npm run build
NODE_ENV=production node node_modules/next/dist/bin/next start -p 3000
```

systemd unit 参考（旧机原文）：

```ini
[Unit]
Description=Yume — AI interactive novel (Next.js)
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/yume
Environment=NODE_ENV=production
Environment=NODE_OPTIONS=--no-warnings
Environment=PORT=3000
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -p 3000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

Caddy 反代（旧机只用这一段，HTTPS 自动签）：

```
story.murasaki.loc.cc, story.138-2-51-99.sslip.io {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000 {
		flush_interval -1
	}
}
```

注意：`loc.cc` 这个域名在 Let's Encrypt 上被同域邻居占满了配额（HTTP 429），旧机的证书是从 ZeroSSL 签的。
新机如果签不出证书，把 `story.murasaki.loc.cc` 那一段换成 `rss.138-2-51-99.sslip.io` 那种 `sslip.io` 名字，
或者直接用旧证书（见 `murasaki-certs` 仓库）。
