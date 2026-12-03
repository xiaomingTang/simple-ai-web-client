# 简单 AI 对话 Web 项目

## 使用

1. 安装 Node.js 22.18 或更高版本。
2. 复制 `.env.example` 为 `.env`，填入你的 OpenRouter API Key：

   ```env
   AI_API_KEY=你的OpenRouter密钥
   AI_BASE_URL=https://openrouter.ai/api/v1
   AI_MODEL=openai/gpt-4o-mini
   PORT=3000
   ```

   `AI_MODEL` 可以替换为 OpenRouter 支持的其他模型，例如
   `deepseek/deepseek-chat` 或 `google/gemini-2.0-flash-001`。
3. 安装依赖并启动：

   ```bash
   npm install
   npm run build
   npm start
   ```

4. 打开 http://localhost:3000。

API Key 只由服务端读取，不会发送到浏览器端。

开发时可以使用热重载：

```bash
npm run dev
```

开发模式会监听服务端文件变化并自动重启。AI 回复使用流式输出，会在内容生成过程中逐步显示。
鼠标悬停在消息上可复制消息或编辑自己的消息；编辑会移除该消息及其后的对话。
输入框会随内容增高，最多显示 6 行；查看历史消息时，新的流式回复不会强制滚动到底部。
