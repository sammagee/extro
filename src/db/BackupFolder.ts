import { unzipSync } from 'fflate'

// Finder backups store Manifest.db at the root and each hashed file under
// the first two characters of its ID. Only read file contents when requested.
export interface BackupFolder {
  getFile(id: string): Promise<File>
}

export async function demoFolder(): Promise<BackupFolder> {
  const response = await fetch('/demo.zip')
  if (!response.ok) throw new Error('Sample backup unavailable')
  const entries = unzipSync(new Uint8Array(await response.arrayBuffer()))
  const index = new Map<string, File>()
  for (const [path, bytes] of Object.entries(entries)) {
    const name = path.split('/').at(-1)!
    index.set(name, new File([new Uint8Array(bytes)], name))
  }
  return indexedFolder(index)
}

export function nativeFolder(root: FileSystemDirectoryHandle): BackupFolder {
  return {
    async getFile(id) {
      const directory =
        id === 'Manifest.db'
          ? root
          : await root.getDirectoryHandle(id.slice(0, 2))
      return (await directory.getFileHandle(id)).getFile()
    },
  }
}

export async function selectedFolder(files: FileList): Promise<BackupFolder> {
  const index = new Map<string, File>()
  let root: string | undefined
  for (let i = 0; i < files.length; i++) {
    // Yield periodically while indexing large photo libraries on mobile.
    if (i && i % 4096 === 0)
      await new Promise((resolve) => setTimeout(resolve, 0))
    const file = files[i]
    const path = file.webkitRelativePath.replace(/^\//, '')
    const slash = path.indexOf('/')
    if (slash < 1) throw new Error('Missing folder path')
    root ??= path.slice(0, slash)
    if (path.slice(0, slash) !== root) throw new Error('Select one backup')
    const relative = path.slice(slash + 1)
    if (
      relative === 'Manifest.db' ||
      (/^[a-f0-9]{40}$/i.test(file.name) &&
        relative === file.name.slice(0, 2) + '/' + file.name)
    ) {
      index.set(file.name, file)
    }
  }
  return indexedFolder(index)
}

function indexedFolder(index: Map<string, File>): BackupFolder {
  return {
    async getFile(id) {
      const file = index.get(id)
      if (!file) throw new DOMException('Missing backup file', 'NotFoundError')
      return file
    },
  }
}
