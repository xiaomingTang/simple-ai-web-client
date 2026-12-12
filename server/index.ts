import './load-env.ts'

import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { parseRequestBody, RequestBodyError } from './parse-request-body.ts'

const webDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'web')

const port = Number(process.env.PORT ?? 3000)
const baseUrl = (process.env.AI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/+$/, '')

const chatRequestSchema = z.object(
  {
    apiKey: z
      .string({ error: '请先在设置中填写 API Key。' })
      .trim()
      .min(1, '请先在设置中填写 API Key。'),
    model: z
      .string({ error: '请先在设置中填写 AI 模型。' })
      .trim()
      .min(1, '请先在设置中填写 AI 模型。'),
    messages: z
      .array(
        z.looseObject(
          {
            role: z.enum(['user', 'assistant', 'system'], { error: '消息格式不正确。' }),
            content: z.string({ error: '消息格式不正确。' }),
          },
          { error: '消息格式不正确。' },
        ),
        { error: 'messages 必须是非空数组。' },
      )
      .min(1, 'messages 必须是非空数组。'),
  },
  { error: '请求体格式不正确。' },
)

function sendJson(
  response: import('node:http').ServerResponse,
  status: number,
  body: unknown,
): void {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
  })
  response.end(JSON.stringify(body))
}

async function handleChat(
  request: import('node:http').IncomingMessage,
  response: import('node:http').ServerResponse,
): Promise<void> {
  const controller = new AbortController()
  const abortOnDisconnect = () => {
    if (!response.writableEnded) {
      controller.abort()
    }
  }
  response.on('close', abortOnDisconnect)
  try {
    await streamChat(request, response, controller.signal)
  } finally {
    response.off('close', abortOnDisconnect)
  }
}

async function streamChat(
  request: import('node:http').IncomingMessage,
  response: import('node:http').ServerResponse,
  signal: AbortSignal,
): Promise<void> {
  const { apiKey, model, messages } = await parseRequestBody(request, chatRequestSchema)

  const upstream = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model, messages, stream: true }),
    signal,
  })

  if (!upstream.ok) {
    const result = (await upstream.json()) as { error?: { message?: string } }
    sendJson(response, upstream.status, {
      error: result.error?.message ?? 'AI 服务请求失败。',
    })
    return
  }

  if (!upstream.body) {
    sendJson(response, 502, { error: 'AI 服务没有返回可读取的数据流。' })
    return
  }

  response.writeHead(200, {
    'Cache-Control': 'no-cache',
    'Content-Type': 'text/event-stream; charset=utf-8',
    Connection: 'keep-alive',
  })

  const reader = upstream.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      const events = buffer.split('\n\n')
      buffer = events.pop() ?? ''

      for (const event of events) {
        const data = event
          .split('\n')
          .find((line) => line.startsWith('data:'))
          ?.slice(5)
          .trim()
        if (!data || data === '[DONE]') {
          continue
        }
        const chunk = JSON.parse(data) as {
          choices?: Array<{ delta?: { content?: string } }>
        }
        const content = chunk.choices?.[0]?.delta?.content
        if (content) {
          response.write(`data: ${JSON.stringify({ content })}\n\n`)
        }
      }

      if (done) {
        break
      }
    }
    response.write('data: [DONE]\n\n')
  } catch (error) {
    if (!signal.aborted) {
      console.error(error)
      response.write(`data: ${JSON.stringify({ error: '读取 AI 响应流时失败。' })}\n\n`)
    }
  } finally {
    reader.releaseLock()
    response.end()
  }
}

async function serveStatic(
  pathname: string,
  response: import('node:http').ServerResponse,
): Promise<void> {
  const requestedPath = pathname === '/' ? '/index.html' : pathname
  const filePath = normalize(join(webDir, requestedPath))
  if (!filePath.startsWith(webDir)) {
    response.writeHead(403)
    response.end('Forbidden')
    return
  }

  try {
    const content = await readFile(filePath)
    const contentTypes: Record<string, string> = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.svg': 'image/svg+xml',
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(filePath)] ?? 'application/octet-stream',
    })
    response.end(content)
  } catch {
    response.writeHead(404)
    response.end('Not found')
  }
}

const server = createServer(async (request, response) => {
  try {
    const pathname = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)
      .pathname
    if (request.method === 'POST' && pathname === '/api/chat') {
      await handleChat(request, response)
      return
    }
    if (request.method === 'GET' && pathname === '/api/health') {
      sendJson(response, 200, { status: 'ok' })
      return
    }
    if (request.method === 'GET') {
      await serveStatic(pathname, response)
      return
    }
    sendJson(response, 405, { error: 'Method not allowed' })
  } catch (error) {
    if (response.destroyed) {
      return
    }
    if (error instanceof RequestBodyError) {
      sendJson(response, 400, { error: error.message })
      return
    }
    console.error(error)
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : '服务器内部错误。',
    })
  }
})

server.listen(port, () => {
  if (!process.argv.includes('--no-startup-log')) {
    console.log(`AI chat is running at http://localhost:${port}`)
  }
})
