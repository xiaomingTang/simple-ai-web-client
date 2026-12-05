import { readFileSync } from 'node:fs'
import { join } from 'node:path'

function loadEnv(): void {
  try {
    const env = readFileSync(join(process.cwd(), '.env'), 'utf8')
    for (const line of env.split(/\r?\n/)) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/)
      if (!match) {
        continue
      }
      const [, key, rawValue] = match
      if (process.env[key] === undefined) {
        process.env[key] = rawValue.replace(/^(['"])(.*)\1$/, '$2')
      }
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error
    }
  }
}

loadEnv()
