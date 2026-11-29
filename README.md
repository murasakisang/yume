# 余白 · AI 互动小说

一个可玩的、中文优先的 AI 互动小说服务。技术上是「模型 + 记忆 + 结构化状态 + 存档树」四件套，
产品上对标 OOC / ISEKA I ZERO 那类「可玩的动画」，但内容与界面是自己的。

线上地址（测试）：<https://story.138-2-51-99.sslip.io>
正式域名：`story.murasaki.loc.cc`（DNS 加一条 A 记录指向 `138.2.51.99` 即可，Caddy 会自动签证书）

## 目录

- 首页 `/` — 作品墙 + 最近存档
- 作品页 `/s/[slug]` — 世界观、角色、设定集、开始按钮、历史存档
- 游玩页 `/play/[id]` — 叙事流 + 状态面板 + 输入区
- 设置 `/settings` — 模型地址 / Key / 模型名 / 输出语言 / 温度

## 技术栈

| 层 | 选择 | 说明 |
|---|---|---|
| 框架 | Next.js 16（App Router）+ React 19 + TypeScript | 关掉了 `cacheComponents`，全程按请求渲染 |
| 样式 | Tailwind v4 + 一小组自有 CSS 变量 | 暗色「深夜影院」基调，朱砂色强调 |
| 字体 | 自托管 Noto Serif/Sans CJK，按 unicode-range 切片 | 共 72 个 woff2，单页只拉几片，不依赖 Google Fonts |
| 数据库 | `node:sqlite`（内置，零依赖） | `data/yume.db`，WAL 模式 |
| 模型 | 默认走本站免费通道；也可用用户自己的 OpenAI 兼容 `/v1/chat/completions` | 免费通道的地址、模型名和密钥只在服务端进程里，浏览器只能调 `/api/free-model` |
| 进程 | systemd `yume.service` → `127.0.0.1:3000` | 前面 Caddy 反代 + 自动 HTTPS |

## 关键实现

**记忆（三层）**

1. 最近 16 条消息原文进 prompt；
2. 每 12 回合，把「第 N-14 条之前」的内容折叠进 `sessions.memory`（滚动摘要，≤400 字），
   已进入原文窗口的部分不重复摘要；
3. `lore` 关键词触发：正文提到「虎符」「雾钟」这类词，才把对应设定注入，省 token 又准。

**结构化状态**

每回合在叙事之后追加一次小请求（`state_model`，可以配个便宜的模型），要求模型只输出：

```json
{ "state": { "stats": [...], "affinity": [...], "flags": [...] }, "choices": ["…","…","…"] }
```

服务端 `lib/state.ts` 负责校验与合并：数值 clamp、列表去重截断、字段类型不对就丢弃。
**原则是「代码负责计数，模型负责写和判断」**——不让模型自己记钱数。
面板上的血条、好感度、状态都来自这份 JSON，不是从正文里猜的。

**存档即树**

每条消息有 `parent_id`，会话有 `head_id`。

- 重写上一回合：从最后一条 user 消息重新分叉，旧回复留作旁支，不删除；
- 从这里重新开始：把 `head_id` 指回任意历史消息，并恢复该处最近的状态快照。

**prompt 的两套声音**

- `story` 模式：第二人称「你」，150–350 字，禁止替玩家做决定，NPC 有自己的目的；
- `chat` 模式：角色第一人称，1–4 句，像真人发消息，明确告诉模型「别用其他角色的名字称呼玩家」
  （这个 bug 真出现过：模型把同班同学的名字安到了玩家头上）。

## 模型通道

两种，用户在 `/settings` 选：

1. **本站免费通道**（默认）：浏览器 POST 到 `/api/free-model`，服务端再用 `FREE_MODEL_*` 环境变量去请求上游。
   前端代码、页面源码和接口响应里都拿不到上游地址、模型名和密钥；响应中的 `model` 统一写成 `free`，推理过程字段也会被去掉。
   每人每天额度由 `FREE_DAILY_TURNS` 控制（默认 60 回合），记在 `free_usage` 表，按 UTC 日切分。
2. **用户自己的模型**：地址、模型名、API Key 存在浏览器 `localStorage`，由浏览器直连服务商（需允许 CORS）。

不配 `FREE_MODEL_BASE_URL` / `FREE_MODEL_NAME` 时，设置页只显示第二种。

## 账号与存档隔离

已接入 Clerk（应用 `Tensei`，开发实例）。密钥在 `.env.local`：`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY`。

- 未登录访问任何页面会跳到 `/sign-in`，接口返回 401；`/sign-in`、`/sign-up` 保持公开。
- 注册/登录方式：邮箱 + 密码（用户名与手机号已设为非必填），密码至少 8 位，命中泄露库会被拒。
- 新设备登录会要邮箱验证码，这是 Clerk 的默认防护。
- 存档按 `sessions.owner_id`（Clerk user id）隔离，列表、阅读、续写、回退、删除都带 owner 条件，别人的存档一律 404。
- 旧存档（`owner_id IS NULL`）默认隐藏；把 `LEGACY_SAVE_OWNER` 设成某个账号的 user id 或邮箱，该账号首次登录时接手一次。
- `CLERK_APP_ORIGIN` 是正式域名，用于生成登录回跳；本地测试时用 `CLERK_EXTRA_ORIGINS` 加额外来源。
- 用 `npx -y clerk@latest` 管理：`users list`、`config pull/patch`、`env pull`。

当前仍是开发实例（`pk_test_` / `sk_test_`），用户数和流量有限制。正式开放前需要：

1. 在 Clerk 控制台把开发实例提升为生产实例（`npx -y clerk@latest deploy --mode agent --domain <域名>`），或把生产密钥换进 `.env.local`。
2. 在 Clerk 的 Domains 里确认 `story.murasaki.loc.cc`。
3. **删掉 Caddy 的 basic auth**：已完成，门禁全在应用里。
4. 按需在控制台开启 Google 登录（代码已支持，需要在 Clerk 里配 OAuth 凭据）。

## 本地开发 / 部署

```bash
npm ci
# 根据 MIGRATION.md 将本地开发所需的变量写入 .env.local
npm run dev                        # http://localhost:3000
```

在设置页填写自己的模型接口、模型名和 API Key。浏览器直接请求模型接口，服务商需允许余白站点跨域访问。

Clerk 相关命令：

```bash
npx -y clerk@latest doctor              # 检查集成
npx -y clerk@latest users list          # 看已注册账号
npx -y clerk@latest config pull         # 看登录/注册策略
npx -y clerk@latest env pull            # 拉开发密钥到 .env.local
```

Caddy 片段（已生效）：

```
story.murasaki.loc.cc, story.138-2-51-99.sslip.io {
	encode zstd gzip
	# 门禁在应用里做（Clerk 登录），没有 basic auth。
	reverse_proxy 127.0.0.1:3000 { flush_interval -1 }   # SSE 必须
}
```

## 已知限制 / 下一步

1. **账号仍是开发实例**：`pk_test_` / `sk_test_` 有用户数与速率上限，正式开放前要提升到生产实例。
2. **用户自带 Key**：接口地址和 API Key 保存在浏览器的 localStorage。模型请求由浏览器发出，服务端保存剧情与存档。
3. **没有配图/语音**：本机 `sdxl-web`(18090) 的上游 18080 没在跑，且无 GPU，暂用纯排版封面。
   将来接图像/ TTS 时，接口位置在 `lib/llm.ts` 旁边新增即可。
4. **内容分级**：现在只有 `rating` 标签，没有实际拦截。面向用户前必须做年龄门槛与审核。
5. **Let's Encrypt 限额**：`loc.cc` 这个注册域名 7 天内已签满 50 张证书，
   `story.murasaki.loc.cc` 要等配额刷新（2026-11-25 20:06 UTC 之后）Caddy 会自动补签。

## 目录速览

```
app/
  page.tsx                  作品墙
  s/[slug]/page.tsx         作品详情
  play/[id]/page.tsx        游玩页（服务端壳）
  settings/page.tsx         设置
  api/sessions/…            存档增删改查 + 回退
  api/turn/route.ts         生成回合提示、保存浏览器返回的剧情和状态，处理预写分支
components/
  PlayClient.tsx            叙事流、状态面板、输入与选项
  SettingsForm.tsx          模型配置
  StoryCard / SessionList / StartStory
lib/
  db.ts          sqlite 与数据访问
  llm.ts         OpenAI 兼容客户端（流式 + JSON）
  prompts.ts     story / chat / state 三套 prompt
  state.ts       状态校验与合并、JSON 容错解析
  memory.ts      滚动摘要
  seed.ts        四部作品与人物、设定集
```

## 当前部署（Oracle · `isekai.ggff.net`）

- Caddy 将流量转发到 `localhost:3000`。Oracle 上的 Next.js 也用 `next start --hostname localhost --port 3000` 启动，避免代理握手重复跳转。
- 当前使用现有 Clerk 应用的 **Development** 实例。Oracle 通过 systemd 环境文件加载配置，`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` 必须在构建时可用。
- `CLERK_APP_ORIGIN` 设为 `https://isekai.ggff.net`。迁移测试时填新站点的完整 HTTPS 地址，正式切换时再改回正式域名。
- 剧本素材库在 `data/wutan-epub.db`。线上玩家存档和密钥需要单独迁移。

详见 [迁移与部署](MIGRATION.md)。
