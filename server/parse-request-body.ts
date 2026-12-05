import type { IncomingMessage } from 'node:http'
import type { ZodType } from 'zod'

export class RequestBodyError extends Error {}

export async function parseRequestBody<T>(
  request: IncomingMessage,
  schema: ZodType<T>,
): Promise<T> {
  let body = ''
  for await (const chunk of request) {
    body += chunk
  }

  let input: unknown
  try {
    input = JSON.parse(body)
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error
    }
    throw new RequestBodyError('请求体不是有效的 JSON')
  }

  const result = schema.safeParse(input)
  if (!result.success) {
    throw new RequestBodyError(result.error.issues[0].message)
  }
  return result.data
}
