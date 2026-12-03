import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

type ChatMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

const root = fileURLToPath(new URL("..", import.meta.url));
const publicDir = join(root, "public");

function loadEnv(): void {
  try {
    const env = readFileSync(join(root, ".env"), "utf8");
    for (const line of env.split(/\r?\n/)) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      const [, key, rawValue] = match;
      if (process.env[key] === undefined) {
        process.env[key] = rawValue.replace(/^(['"])(.*)\1$/, "$2");
      }
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

loadEnv();

const port = Number(process.env.PORT ?? 3000);
const apiKey = process.env.AI_API_KEY;
const baseUrl = (
  process.env.AI_BASE_URL ?? "https://api.openai.com/v1"
).replace(/\/+$/, "");
const model = process.env.AI_MODEL ?? "gpt-4o-mini";
console.log({ model });

function sendJson(
  response: import("node:http").ServerResponse,
  status: number,
  body: unknown,
): void {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(body));
}

async function readBody(
  request: import("node:http").IncomingMessage,
): Promise<unknown> {
  let body = "";
  for await (const chunk of request) body += chunk;
  try {
    return JSON.parse(body);
  } catch {
    throw new Error("请求体不是有效的 JSON");
  }
}

async function handleChat(
  request: import("node:http").IncomingMessage,
  response: import("node:http").ServerResponse,
): Promise<void> {
  if (!apiKey) {
    sendJson(response, 500, {
      error: "服务端未配置 AI_API_KEY，请先填写 .env 文件。",
    });
    return;
  }

  const body = (await readBody(request)) as { messages?: unknown };
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    sendJson(response, 400, { error: "messages 必须是非空数组。" });
    return;
  }

  const messages = body.messages.filter(
    (message): message is ChatMessage =>
      typeof message === "object" &&
      message !== null &&
      ["user", "assistant", "system"].includes((message as ChatMessage).role) &&
      typeof (message as ChatMessage).content === "string",
  );

  if (messages.length !== body.messages.length) {
    sendJson(response, 400, { error: "消息格式不正确。" });
    return;
  }

  const upstream = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, messages, stream: true }),
  });

  if (!upstream.ok) {
    const result = (await upstream.json()) as { error?: { message?: string } };
    sendJson(response, upstream.status, {
      error: result.error?.message ?? "AI 服务请求失败。",
    });
    return;
  }

  if (!upstream.body) {
    sendJson(response, 502, { error: "AI 服务没有返回可读取的数据流。" });
    return;
  }

  response.writeHead(200, {
    "Cache-Control": "no-cache",
    "Content-Type": "text/event-stream; charset=utf-8",
    Connection: "keep-alive",
  });

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const events = buffer.split("\n\n");
      buffer = events.pop() ?? "";

      for (const event of events) {
        const data = event
          .split("\n")
          .find((line) => line.startsWith("data:"))
          ?.slice(5)
          .trim();
        if (!data || data === "[DONE]") continue;
        const chunk = JSON.parse(data) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const content = chunk.choices?.[0]?.delta?.content;
        if (content) response.write(`data: ${JSON.stringify({ content })}\n\n`);
      }

      if (done) break;
    }
    response.write("data: [DONE]\n\n");
  } catch (error) {
    console.error(error);
    response.write(
      `data: ${JSON.stringify({ error: "读取 AI 响应流时失败。" })}\n\n`,
    );
  } finally {
    response.end();
  }
}

async function serveStatic(
  pathname: string,
  response: import("node:http").ServerResponse,
): Promise<void> {
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = normalize(join(publicDir, requestedPath));
  if (!filePath.startsWith(publicDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    const content = await readFile(filePath);
    const contentTypes: Record<string, string> = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
    };
    response.writeHead(200, {
      "Content-Type":
        contentTypes[extname(filePath)] ?? "application/octet-stream",
    });
    response.end(content);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
}

const server = createServer(async (request, response) => {
  try {
    const pathname = new URL(
      request.url ?? "/",
      `http://${request.headers.host ?? "localhost"}`,
    ).pathname;
    if (request.method === "POST" && pathname === "/api/chat") {
      await handleChat(request, response);
      return;
    }
    if (request.method === "GET") {
      await serveStatic(pathname, response);
      return;
    }
    sendJson(response, 405, { error: "Method not allowed" });
  } catch (error) {
    console.error(error);
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : "服务器内部错误。",
    });
  }
});

server.listen(port, () => {
  console.log(`AI chat is running at http://localhost:${port}`);
});
