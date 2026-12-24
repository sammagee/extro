import { sql } from 'drizzle-orm'
import type { Database } from '../db/SQL'

// Older schemas only have message.text. Skip reading blobs for nonempty text.
export function attributedBody(db: Database) {
  const columns = db.all(sql`PRAGMA table_info(message)`)
  return columns.some(([, name]) => name === 'attributedBody')
    ? sql`CASE WHEN COALESCE(message.text, '') = '' THEN message.attributedBody END`
    : sql`NULL`
}

const utf8 = new TextDecoder('utf-8', { fatal: true })

export function messageText(text: unknown, body: unknown) {
  const value = typeof text === 'string' && text ? text : decodeBody(body)
  return value.replaceAll('\ufffc', '[Attachment]')
}

function decodeBody(body: unknown) {
  if (!(body instanceof Uint8Array) || body.length < 16) return ''
  // NSAttributedString archives encode their first NSString as a length-prefixed
  // UTF-8 string. Read only that value, never trailing attributes or objects.
  if (new TextDecoder().decode(body.subarray(2, 13)) !== 'streamtyped')
    return ''
  const marker = body.findIndex(
    (byte, i) => byte === 0x84 && body[i + 1] === 1 && body[i + 2] === 0x2b
  )
  if (marker < 0) return ''
  let offset = marker + 3
  let length = body[offset++]
  if (length === 0x81 || length === 0x82) {
    const size = length === 0x81 ? 2 : 4
    if (offset + size > body.length) return ''
    const view = new DataView(body.buffer, body.byteOffset + offset, size)
    length = size === 2 ? view.getUint16(0, true) : view.getUint32(0, true)
    offset += size
  }
  if (body[offset + length] !== 0x86) return ''
  try {
    return utf8.decode(body.subarray(offset, offset + length))
  } catch {
    return ''
  }
}
