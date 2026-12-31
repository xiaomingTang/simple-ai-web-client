import { unzipSync } from 'fflate'

export type SystemPromptFile = {
  id: string
  name: string
  content: string
}

export type SystemPromptGroup = {
  id: string
  name: string
  files: SystemPromptFile[]
}

const databaseName = 'simple-ai-chat'
const storeName = 'system-prompt-groups'
const databaseVersion = 1

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion)
    request.onerror = () => {
      request.result?.close()
      reject(request.error ?? new Error('打开本地提示词存储失败。'))
    }
    request.onupgradeneeded = () => {
      request.result.createObjectStore(storeName, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
  })
}

export async function readSystemPromptGroups(): Promise<SystemPromptGroup[]> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    try {
      const transaction = database.transaction(storeName, 'readonly')
      const request = transaction.objectStore(storeName).getAll()
      const closeAndReject = (error: DOMException | null) => {
        database.close()
        reject(error ?? new Error('读取本地提示词失败。'))
      }
      request.onerror = () => closeAndReject(request.error)
      transaction.onerror = () => closeAndReject(transaction.error)
      transaction.onabort = () => closeAndReject(transaction.error)
      request.onsuccess = () => {
        database.close()
        resolve(request.result as SystemPromptGroup[])
      }
    } catch (error) {
      database.close()
      reject(error)
    }
  })
}

export async function saveSystemPromptGroups(groups: SystemPromptGroup[]): Promise<void> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    try {
      const transaction = database.transaction(storeName, 'readwrite')
      const closeAndReject = (error: DOMException | null) => {
        database.close()
        reject(error ?? new Error('保存本地提示词失败。'))
      }
      transaction.oncomplete = () => {
        database.close()
        resolve()
      }
      transaction.onerror = () => closeAndReject(transaction.error)
      transaction.onabort = () => closeAndReject(transaction.error)
      const store = transaction.objectStore(storeName)
      store.clear()
      for (const group of groups) {
        store.put(group)
      }
    } catch (error) {
      database.close()
      reject(error)
    }
  })
}

function createId(): string {
  return crypto.randomUUID()
}

function cleanPath(path: string): string {
  return path
    .split('/')
    .filter((part) => part && part !== '.' && part !== '..')
    .join('/')
}

function containsHiddenPathPart(path: string): boolean {
  return path.split('/').some((part) => part.startsWith('.'))
}

export async function parseSystemPromptArchive(file: File): Promise<SystemPromptGroup[]> {
  const archive = unzipSync(new Uint8Array(await file.arrayBuffer()))
  const groups = new Map<string, SystemPromptFile[]>()

  for (const [archivePath, bytes] of Object.entries(archive)) {
    if (containsHiddenPathPart(archivePath)) {
      continue
    }
    const path = cleanPath(archivePath)
    if (!path || archivePath.endsWith('/')) {
      continue
    }

    const [groupName, ...fileParts] = path.split('/')
    const fileName = fileParts.join('/')
    const name = fileName || groupName
    const files = groups.get(groupName) ?? []
    files.push({
      id: createId(),
      name,
      content: new TextDecoder().decode(bytes),
    })
    groups.set(groupName, files)
  }

  return [...groups.entries()].map(([name, files]) => ({
    id: createId(),
    name,
    files: files.sort((left, right) => left.name.localeCompare(right.name)),
  }))
}
