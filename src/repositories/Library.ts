import type { BackupFolder } from '../db/BackupFolder'
import { eq, sql as query } from 'drizzle-orm'
import { queryBuilder } from '../db/SQL'
import { manifest } from '../db/schema'
import { zipSync } from 'fflate'
import type { Sqlite3Static } from '@sqlite.org/sqlite-wasm'
import { Database } from '../db/SQL'
import Locations from '../config/locations'

export type Entry = { id: string; path: string; name: string; date?: string }
export type Library = Awaited<ReturnType<typeof inventory>>

export async function original(folder: BackupFolder, item: Entry) {
  return folder.getFile(item.id)
}

export async function readDatabase<T>(
  sql: Sqlite3Static,
  file: File,
  read: (db: Database) => T
) {
  const db = new Database(sql, new Uint8Array(await file.arrayBuffer()))
  try {
    return read(db)
  } finally {
    db.close()
  }
}

export async function inventory(sql: Sqlite3Static, folder: BackupFolder) {
  const photos: Entry[] = []
  const files: Entry[] = []
  const assets = new Map<string, Entry>()
  let notes: Entry | undefined
  let notesLog: Entry | undefined
  let catalog: Entry | undefined
  const ids = new Set<string>()
  try {
    const indexFile = await folder.getFile('Manifest.db')
    await readDatabase(sql, indexFile, (db) => {
      const filesQuery = queryBuilder
        .select({
          id: manifest.id,
          domain: manifest.domain,
          path: manifest.path,
        })
        .from(manifest)
        .where(eq(manifest.flags, 1))
      for (const [fileID, fileDomain, relativePath] of db.rows(filesQuery)) {
        const id = String(fileID)
        const domain = String(fileDomain)
        const path = String(relativePath)
        const name = path.split('/').at(-1)
        if (!name || !/^[a-f0-9]{40}$/i.test(id)) continue
        if (Object.values(Locations).includes(id)) ids.add(id)
        const item: Entry = { id, path, name }
        if (domain === 'CameraRollDomain' || domain === 'MediaDomain') {
          if (
            /^(Media\/)?DCIM\/.+\.(heic|heif|jpe?g|png|gif|webp|dng|mov|mp4|m4v)$/i.test(
              path
            )
          )
            photos.push(item)
          if (path.endsWith('PhotoData/Photos.sqlite')) catalog = item
        }
        if (domain === 'AppDomainGroup-group.com.apple.notes') {
          if (path === 'NoteStore.sqlite') notes = item
          if (path === 'NoteStore.sqlite-wal') notesLog = item
          const identifier = path.match(/(?:^|\/)Media\/([^/]+)\//)?.[1]
          if (identifier) assets.set(identifier.toLowerCase(), item)
        }
        if (
          /^(AppDomain(Group)?-|HomeDomain$|MediaDomain$)/.test(domain) &&
          /^(Documents|File Provider Storage|Library\/Mobile Documents|Media\/Downloads)\//.test(
            path
          )
        ) {
          files.push({
            ...item,
            path: domain.replace(/^AppDomain(Group)?-/, '') + '/' + path,
          })
        }
      }
    })
  } catch (error) {
    // Older backups may have only the known hashed databases.
    if (!(error instanceof DOMException && error.name === 'NotFoundError'))
      throw error
    for (const id of Object.values(Locations)) {
      try {
        await original(folder, { id, name: '', path: '' })
        ids.add(id)
      } catch {
        /* Optional database */
      }
    }
    if (!ids.size) throw error
  }
  if (catalog && photos.length) {
    try {
      const byPath = new Map(
        photos.map((item) => [item.path.replace(/^Media\//, ''), item])
      )
      await readDatabase(sql, await original(folder, catalog), (db) => {
        for (const [directory, name, taken] of db.rows(
          query`SELECT ZDIRECTORY, ZFILENAME, date(ZDATECREATED + 978307200, 'unixepoch') FROM ZASSET`
        )) {
          const photo = byPath.get(directory + '/' + name)
          if (photo && taken) photo.date = String(taken)
        }
      })
    } catch {
      /* DCIM originals can still be browsed without Photos metadata. */
    }
  }
  photos.sort(
    (a, b) =>
      (b.date ?? '').localeCompare(a.date ?? '') || b.path.localeCompare(a.path)
  )
  files.sort((a, b) => a.path.localeCompare(b.path))
  return {
    photos,
    files,
    notes,
    notesLog,
    assets,
    messages: ids.has(Locations.SMS),
    voicemail: ids.has(Locations.Voicemails),
  }
}

export function save(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.download = name.replace(/[\\/:*?"<>|]/g, '_')
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

export async function archive(
  folder: BackupFolder,
  items: Entry[],
  filename: string
) {
  return saveArchive(items, filename, (item) => original(folder, item))
}

export async function saveArchive<T extends { path: string }>(
  items: T[],
  filename: string,
  read: (item: T) => Promise<Blob>
) {
  const data: Record<string, Uint8Array> = Object.create(null)
  let size = 0
  for (const item of items) {
    if (
      item.path
        .split('/')
        .some(
          (part) =>
            !part || part === '.' || part === '..' || /[\\:\0]/.test(part)
        ) ||
      item.path in data
    )
      throw new Error('Invalid or duplicate path')
    const file = await read(item)
    size += file.size
    if (size > 256 * 1024 * 1024) throw new Error('Folder too large')
    data[item.path] = new Uint8Array(await file.arrayBuffer())
  }
  save(
    new Blob([new Uint8Array(zipSync(data, { level: 0 }))]),
    filename + '.zip'
  )
}
