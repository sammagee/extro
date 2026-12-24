// SQLite deserializes a single file. Apply only committed frames from the current WAL
// generation to a private copy. https://sqlite.org/fileformat2.html#walformat
export async function snapshot(
  database: ArrayBuffer,
  readLog?: () => Promise<ArrayBuffer>
) {
  if (readLog) {
    try {
      const log = await readLog()
      if (log.byteLength)
        return { bytes: applyLog(database, log), incomplete: false }
    } catch {
      // A backup may list a missing or truncated sidecar. Keep checkpointed notes.
      return { bytes: new Uint8Array(database), incomplete: true }
    }
  }
  return { bytes: new Uint8Array(database), incomplete: false }
}

function applyLog(database: ArrayBuffer, log: ArrayBuffer) {
  const base = new Uint8Array(database)
  if (log.byteLength < 32) throw new Error('Incomplete WAL header')
  const wal = new DataView(log)
  const magic = wal.getUint32(0)
  const littleEndian = magic === 0x377f0682
  const pageSize = wal.getUint32(8)
  const dbSize = new DataView(database).getUint16(16)
  if (
    (!littleEndian && magic !== 0x377f0683) ||
    wal.getUint32(4) !== 3007000 ||
    pageSize !== (dbSize === 1 ? 65536 : dbSize) ||
    pageSize < 512 ||
    (pageSize & (pageSize - 1)) !== 0
  )
    throw new Error('Invalid Notes WAL')

  let first = 0
  let second = 0
  function update(start: number, length: number) {
    for (let i = start; i < start + length; i += 8) {
      first = (first + wal.getUint32(i, littleEndian) + second) >>> 0
      second = (second + wal.getUint32(i + 4, littleEndian) + first) >>> 0
    }
  }
  function matches(offset: number) {
    return (
      first === wal.getUint32(offset) && second === wal.getUint32(offset + 4)
    )
  }
  update(0, 24)
  if (!matches(24)) throw new Error('Invalid WAL header')
  const stride = 24 + pageSize
  let lastCommit = 0
  let size = 0
  for (let offset = 32; offset + stride <= log.byteLength; offset += stride) {
    if (
      wal.getBigUint64(offset + 8) !== wal.getBigUint64(16) ||
      !wal.getUint32(offset)
    )
      break
    update(offset, 8)
    update(offset + 24, pageSize)
    if (!matches(offset + 16)) break
    const pages = wal.getUint32(offset + 4)
    if (pages) {
      lastCommit = offset
      size = pages * pageSize
    }
  }
  if (!lastCommit) return base
  if (size > database.byteLength + log.byteLength)
    throw new Error('Invalid WAL size')
  const result = new Uint8Array(size)
  result.set(base.subarray(0, size))
  for (let offset = 32; offset <= lastCommit; offset += stride) {
    const start = (wal.getUint32(offset) - 1) * pageSize
    if (start < size)
      result.set(new Uint8Array(log, offset + 24, pageSize), start)
  }
  return result
}
