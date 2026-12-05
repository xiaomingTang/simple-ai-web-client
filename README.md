# 简单 AI 对话 Web 项目

## 目录结构

- `web/`：React + TypeScript + Tailwind CSS 4 前端。
- `server/`：Node.js API provider，负责代理 AI 请求和提供生产环境静态资源。
- `dist/web/`、`dist/server/index.js`：生产构建产物；服务端入口已打包所需依赖。
- `biome.json`：统一格式化、导入排序和代码检查配置。
- `.vscode/`：Biome、Tailwind CSS 和 TypeScript 编辑器配置。

## 使用

1. 安装 Node.js 22.18 或更高版本。
2. 复制 `.env.example` 为 `.env`，配置 AI 服务地址：

   ```env
   AI_BASE_URL=https://openrouter.ai/api/v1
   PORT=3000
   ```

3. 安装依赖并启动：

   ```bash
   npm install
   npm run build
   npm start
   ```

4. 打开 http://localhost:3000，点击右上角设置，填写 API Key 和 AI 模型并保存。

构建完成后，`dist/` 可单独复制到 Node.js 22.18 或更高版本的环境运行
（执行 `node server/index.js`，工作目录下可放置 `.env`）。不需要在目标环境安装 npm 依赖。

API Key 和模型仅保存在当前浏览器的本地存储中，不从服务端或环境变量读取。每次对话时，浏览器会将它们发送给服务端，服务端仅用于代理该次 AI 请求；远程部署时请使用 HTTPS，并注意同源脚本可以读取本地存储。

开发时可以使用热重载：

```bash
npm run dev
```

开发模式会同时启动 Vite 前端和 Node API provider，请访问 http://localhost:5173。修改前端代码时
Vite 会热更新页面；修改服务端代码时 Node 会自动重启。API 会代理到 http://localhost:3000。
生产模式访问 http://localhost:3000，不提供热更新。

AI 回复使用流式输出，会在内容生成过程中逐步显示。
生成时可点击停止按钮终止请求，已输出的内容会保留；点击 AI 回复旁的重试按钮会删除该回复及其后续对话并重新生成。
鼠标悬停在消息上可复制用户或 AI 的消息，也可编辑自己的消息；编辑会移除该消息及其后的对话。不支持 hover 的设备上，操作按钮始终显示，并在滚动查看消息时保持在视野内。
输入框会随内容增高，最多显示 6 行；查看历史消息时，新的流式回复不会强制滚动到底部。

## 代码检查

```bash
npm run check
npm run lint
npm run format
```

Biome 要求 `if`、循环等控制语句使用花括号，可通过 `npm run lint` 检查。

Tailwind CSS 通过 `@tailwindcss/vite` 集成，样式入口为 `web/styles.css`，不再需要
`tailwind.config.js` 或 `postcss.config.js`。
内容区域宽度由主题变量 `--container-content` 控制，可通过 `w-content` 使用。
颜色也在该文件中以用途定义，例如 `bg-primary`、`text-primary-foreground` 和 `border-input-border`。

前端可从 `@mui/material` 引入 MUI 组件；MUI 使用 Emotion 处理样式。应用入口已配置
`NiceModal.Provider`，可以通过 `@ebay/nice-modal-react` 管理弹窗。
