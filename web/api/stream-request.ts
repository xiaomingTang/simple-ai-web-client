export async function* streamRequest(
  input: RequestInfo | URL,
  init: RequestInit,
): AsyncGenerator<string> {
  const response = await fetch(input, init)
  if (!response.ok) {
    const result = (await response.json()) as { error?: string }
    throw new Error(result.error || '请求失败')
  }
  if (!response.body) {
    throw new Error('AI 服务没有返回数据流。')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let finished = false
  let readFailed = false
  try {
    while (true) {
      let result: ReadableStreamReadResult<Uint8Array>
      try {
        result = await reader.read()
      } catch (error) {
        readFailed = true
        throw error
      }
      const { done, value } = result
      finished = done
      buffer += decoder.decode(value, { stream: !done })
      const events = buffer.split('\n\n')
      buffer = events.pop() || ''
      for (const event of events) {
        const data = event
          .split('\n')
          .find((line) => line.startsWith('data:'))
          ?.slice(5)
          .trim()
        if (data) {
          yield data
        }
      }
      if (done) {
        break
      }
    }
  } finally {
    try {
      if (!finished && !readFailed) {
        await reader.cancel()
      }
    } finally {
      reader.releaseLock()
    }
  }
}
