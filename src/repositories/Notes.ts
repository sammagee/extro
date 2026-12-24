import { sql as querySql } from 'drizzle-orm'
import { BinaryReader, WireType } from '@bufbuild/protobuf/wire'
import { Database } from '../db/SQL'
import { gunzipSync } from 'fflate'
import type { Entry } from './Library'

type Fields = Map<number, (number | Uint8Array)[]>

// Read only the fields used by NoteStoreProto, skipping unknown extensions.
function fields(bytes?: number | Uint8Array): Fields {
  const result: Fields = new Map()
  if (!(bytes instanceof Uint8Array)) return result
  const reader = new BinaryReader(bytes)
  while (reader.pos < reader.len) {
    const [key, type] = reader.tag()
    if (type !== WireType.LengthDelimited && type !== WireType.Varint) {
      reader.skip(type, key)
      continue
    }
    const values = result.get(key) ?? []
    values.push(type === WireType.Varint ? reader.uint32() : reader.bytes())
    result.set(key, values)
  }
  return result
}

function stringField(message: Fields, key: number) {
  const value = message.get(key)?.[0]
  return value instanceof Uint8Array ? new TextDecoder().decode(value) : ''
}

export function decodeNote(
  data: Uint8Array,
  assets: Map<string, Entry>,
  db: Database
) {
  const columns = db
    .all(querySql`PRAGMA table_info(ZICCLOUDSYNCINGOBJECT)`)
    .map((row) => row[1])
  function resolve(identifier: string) {
    const direct = assets.get(identifier.toLowerCase())
    if (!identifier || direct || !columns.includes('ZIDENTIFIER'))
      return { asset: direct, label: '' }
    const media = columns.includes('ZMEDIA')
    const row =
      db.all(querySql`SELECT ${querySql.raw(media ? 'm.ZIDENTIFIER' : 'NULL')}, ${querySql.raw(columns.includes('ZALTTEXT') ? 'a.ZALTTEXT' : 'NULL')}
      FROM ZICCLOUDSYNCINGOBJECT a
      ${querySql.raw(media ? 'LEFT JOIN ZICCLOUDSYNCINGOBJECT m ON a.ZMEDIA=m.Z_PK' : '')}
      WHERE a.ZIDENTIFIER = ${identifier} COLLATE NOCASE LIMIT 1`)[0]
    return {
      asset: assets.get(String(row?.[0] || '').toLowerCase()),
      label: String(row?.[1] || ''),
    }
  }
  const document = fields(fields(gunzipSync(data)).get(2)?.[0])
  const note = fields(document.get(3)?.[0])
  const text = stringField(note, 2)
  if (!note.has(2)) throw new Error('Unknown note format')
  let offset = 0
  const runs = (note.get(5) ?? []).map((bytes) => {
    const run = fields(bytes)
    const style = fields(run.get(2)?.[0])
    const check = fields(style.get(5)?.[0])
    const attachment = fields(run.get(12)?.[0])
    const { asset, label } = resolve(stringField(attachment, 1))
    const start = offset
    offset += Number(run.get(1)?.[0] ?? 0)
    const weight = Number(run.get(5)?.[0])
    return {
      text: text
        .slice(start, offset)
        .replaceAll('\ufffc', () =>
          asset ? '' : label || '[Attachment unavailable]'
        ),
      bold: weight === 1 || weight === 3 || style.get(1)?.[0] === 0,
      italic: weight === 2 || weight === 3,
      checked:
        check.size && (!start || text[start - 1] === '\n')
          ? Boolean(check.get(2)?.[0])
          : undefined,
      asset,
    }
  })
  return { runs, remainder: text.slice(offset) }
}

export function noteList(db: Database) {
  const columns = db
    .all(querySql`PRAGMA table_info(ZICCLOUDSYNCINGOBJECT)`)
    .map((row) => row[1])
  const column = (name: string) =>
    columns.includes(name)
      ? querySql`n.${querySql.identifier(name)}`
      : querySql`NULL`
  const folder = columns.includes('ZFOLDER') && columns.includes('ZTITLE2')
  const result =
    db.all(querySql`SELECT d.Z_PK, ${column('ZTITLE1')}, ${column('ZSNIPPET')},
    ${column('ZISPASSWORDPROTECTED')}, ${column('ZISPINNED')},
    ${querySql.raw(folder ? 'f.ZTITLE2' : 'NULL')}, ${column('ZMODIFICATIONDATE1')}, ${column('ZFOLDER')}
    FROM ZICNOTEDATA d JOIN ZICCLOUDSYNCINGOBJECT n ON n.Z_PK = d.ZNOTE
    ${querySql.raw(folder ? 'LEFT JOIN ZICCLOUDSYNCINGOBJECT f ON f.Z_PK = n.ZFOLDER' : '')}
    WHERE COALESCE(${column('ZMARKEDFORDELETION')},0) = 0
    ORDER BY 5 DESC, 7 DESC`)
  return result.map(
    ([id, title, snippet, locked, pinned, folder, date, folderId]) => ({
      id: Number(id),
      title: String(title || 'Untitled'),
      snippet: String(snippet || ''),
      locked: Boolean(locked),
      pinned: Boolean(pinned),
      folderId: String(folderId ?? 'other'),
      folder: String(folder || 'Notes'),
      date: date
        ? new Date((Number(date) + 978307200) * 1000).toLocaleDateString()
        : '',
    })
  )
}
