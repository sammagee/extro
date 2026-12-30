import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { sql as query } from 'drizzle-orm'
import BackupContext from '../contexts/BackupContext'
import PreferencesContext, {
  VisibilityMode,
} from '../contexts/PreferencesContext'
import DatabaseFactory from '../db/DatabaseFactory'
import type { Database } from '../db/SQL'

type ReadPhoto = (id: number) => string | undefined
export const PhotoContext = createContext<ReadPhoto | undefined>(undefined)

function photoReader(
  db: Database,
  urls: Map<number, string | undefined>
): ReadPhoto {
  const tables = new Set(
    db
      .all(query`SELECT name FROM sqlite_master WHERE type='table'`)
      .map((row) => row[0])
  )
  const sources = ['ABThumbnailImage', 'ABFullSizeImage']
    .filter((table) => tables.has(table))
    .map((table) => {
      const name = query.identifier(table)
      const hasFormat =
        table === 'ABThumbnailImage' &&
        db
          .all(query`PRAGMA table_info(${name})`)
          .some((row) => row[1] === 'format')
      return {
        name,
        order: hasFormat ? query`ORDER BY format = 0 DESC` : query``,
      }
    })
  return (id) => {
    if (urls.has(id)) return urls.get(id)
    for (const { name, order } of sources) {
      try {
        for (const [data] of db.rows(
          query`SELECT data FROM ${name} WHERE record_id=${id} ${order}`
        )) {
          if (!(data instanceof Uint8Array)) continue
          // Some AddressBook blobs have a prefix before the image signature.
          for (let offset = 0; offset < Math.min(data.length, 16); offset++) {
            const bytes = data.subarray(offset)
            const jpeg =
              bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
            const png =
              bytes[0] === 137 &&
              bytes[1] === 80 &&
              bytes[2] === 78 &&
              bytes[3] === 71
            if (!jpeg && !png) continue
            const url = URL.createObjectURL(
              new Blob([bytes.slice()], {
                type: jpeg ? 'image/jpeg' : 'image/png',
              })
            )
            urls.set(id, url)
            return url
          }
        }
      } catch {
        // An optional image table may differ across backup versions.
      }
    }
    urls.set(id, undefined)
  }
}

export default function ContactPhotos({ children }: { children: ReactNode }) {
  const { sql, backupFolder } = useContext(BackupContext)
  const { visibilityMode } = useContext(PreferencesContext)
  const [read, setRead] = useState<ReadPhoto>()
  useEffect(() => {
    setRead(undefined)
    if (!sql || !backupFolder || visibilityMode === VisibilityMode.Hidden)
      return
    let active = true
    let database: Database | undefined
    const urls = new Map<number, string | undefined>()
    DatabaseFactory.create(sql, backupFolder, 'AddressBookImages')
      .then((db) => {
        if (!active) return db.close()
        database = db
        const reader = photoReader(db, urls)
        setRead(() => reader)
      })
      .catch(() => {
        /* Backups can omit contact images. */
      })
    return () => {
      active = false
      database?.close()
      for (const url of urls.values()) if (url) URL.revokeObjectURL(url)
    }
  }, [sql, backupFolder, visibilityMode])
  return (
    <PhotoContext.Provider
      value={visibilityMode === VisibilityMode.Hidden ? undefined : read}
    >
      {children}
    </PhotoContext.Provider>
  )
}
