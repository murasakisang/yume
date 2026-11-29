# isekai 迁移与部署

项目当前运行在 Oracle 的 `https://isekai.ggff.net`，使用 Node.js 22、Next.js 16 和 SQLite。GitHub 仓库为私有仓库，包含应用源码、静态资源和剧本素材库。

## 构建与启动

```bash
npm ci
npm run build
npm run start -- --hostname 0.0.0.0 --port "${PORT:-3000}"
```

上面的启动命令适用于 Cloady 等容器平台。将平台的 HTTP 服务端口与启动端口设为同一个值。Oracle 原部署由 Caddy 转发到 `localhost:3000`，其启动参数见 README。

## 配置

在平台的环境变量面板配置需要的值。Oracle 当前通过 `/etc/yume/clerk.env`、`/etc/yume/free-model.env` 和 `/etc/yume/gate.env` 加载配置。

| 变量 | 用途 |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | 在构建和运行环境中配置当前 Clerk Development 的公开密钥 |
| `CLERK_SECRET_KEY` | 在运行环境中配置同一 Clerk 实例的私钥 |
| `CLERK_APP_ORIGIN` | 当前部署的完整 HTTPS 地址 |
| `YUME_DATA_DIR` | 持久化存储卷的挂载路径 |
| `FREE_MODEL_BASE_URL`、`FREE_MODEL_NAME`、`FREE_MODEL_API_KEY` | 启用站点免费模型通道时配置 |
| `APP_SECRET`、`APP_PASSWORD` | 使用旧密码门禁时配置 |

沿用当前 Clerk 实例，以便迁移后的账号仍能关联原有存档。把密钥保存在部署平台的环境变量配置中。

## 数据与切换

1. 只运行一个应用副本，把持久化卷挂到 `YUME_DATA_DIR`。确保应用用户可写。
2. 将仓库里的 `data/wutan-epub.db` 复制到存储卷。挂载存储卷后，应用从卷内读取素材。
3. 用 SQLite 的在线备份功能导出 Oracle 上的 `/opt/yume/data/yume.db`，把生成的一致快照复制到卷中作为 `yume.db`。数据库使用 WAL，备份能包括尚未合并到主文件的已提交记录。
4. 在临时 HTTPS 地址验证登录、存档和续写。切换前暂停旧站写入，做最终备份和同步，再把 `CLERK_APP_ORIGIN` 改成 `https://isekai.ggff.net`，并更新该域名的 DNS。
