# 老飘的七合一门户 · Orkestr Portal

一个 Node 服务、一个页面、七个标签页：免费资源雷达、象棋对弈、冷知识日报、涂鸦画板、冥想呼吸、互动选择小说、Excalidraw。

## 本地运行

```bash
npm start
# 打开 http://localhost:3000
```

零依赖，只用 Node 自带 `http` / `fs`，不需要构建步骤。

## 接口

- `GET /` 门户页面，`GET /chess.js` 象棋逻辑，`GET /health`
- `GET /api/resources` 雷达列表（首次启动从 `seed-resources.json` 恢复 15 条真实资源）
- `POST /api/resources` `{action:"add"|"update"|"delete", ...}` 增删改，存在 `data.json`
- `GET /api/resources/export` 导出备份 JSON
- `GET /api/novel/votes` / `POST /api/novel/vote {key:"s1-0"}` 互动小说投票

## 测试

```bash
npm test   # 象棋逻辑测试 + node --check server.js / chess.js
```

象棋测试覆盖：开局双方各 44 个合法走法，车/马/炮/象/士/将/兵的走法、蹩马腿、象眼、炮架、过河、将军判定，以及一段 10 步实战序列。

## 部署到 Orkestr（免费版）

1. Orkestr 控制台 → Projects → New Project，选这个仓库 `als168/orkestr-portal`，分支 `main`。
2. 框架会自动识别为 Node，启动命令 `npm start`（即 `node server.js`），端口用 Orkestr 注入的 `PORT` 环境变量，代码里已经读 `process.env.PORT`。
3. 不需要填任何环境变量。`PORT` 由 Orkestr 自动注入；不需要 Postgres，数据存在容器内 `data.json`。
4. 不需要 Dockerfile，交给 Orkestr 自动生成即可。
5. 点 Deploy，等状态 Live，地址是 `<slug>.orkestr.run`。

## 已知限制（免费版）

- 免费版：1 个项目、1 个环境、0.25 vCPU / 512MB，闲置 30 分钟后休眠，下次访问会慢一点再唤醒。
- 数据持久化：`data.json` 存在容器里，重新部署会被清空，雷达列表会从种子恢复，互动小说票数会清零。改动后请点门户里的“导出备份”。
- Excalidraw 标签用 iframe 嵌 `https://excalidraw.com`，那里的画不会保存到本服务器；轻量随手画请用“涂鸦画板”标签。
- 象棋 AI 是简单 AI：有子可吃就吃，没得吃就随机走一手，不是最强 AI。
