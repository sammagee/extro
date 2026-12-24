import initSQLite, {
  type BindableValue,
  type Database as Connection,
  type Sqlite3Static,
} from '@sqlite.org/sqlite-wasm'
import { type SQLWrapper } from 'drizzle-orm'
import { SQLiteSyncDialect, QueryBuilder } from 'drizzle-orm/sqlite-core'

const dialect = new SQLiteSyncDialect()
export const queryBuilder = new QueryBuilder(dialect)

export class Database {
  private connection: Connection

  constructor({ oo1, wasm, capi }: Sqlite3Static, bytes: Uint8Array) {
    // SQLite cannot deserialize a WAL-mode header. Only modify our private snapshot.
    if (bytes[18] === 2 && bytes[19] === 2) bytes[18] = bytes[19] = 1
    const connection = new oo1.DB(':memory:')
    try {
      const pointer = wasm.allocFromTypedArray(bytes)
      connection.checkRc(
        capi.sqlite3_deserialize(
          connection.pointer!,
          'main',
          pointer,
          bytes.length,
          bytes.length,
          capi.SQLITE_DESERIALIZE_READONLY | capi.SQLITE_DESERIALIZE_FREEONCLOSE
        )
      )
      connection.exec('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON')
      this.connection = connection
    } catch (error) {
      connection.close()
      throw error
    }
  }

  // Stream Drizzle queries so a manifest or a message thread needn't fit in a JS array.
  *rows(query: SQLWrapper) {
    const { sql, params } = dialect.sqlToQuery(query.getSQL())
    const statement = this.connection.prepare(sql)
    try {
      if (params.length) statement.bind(params as BindableValue[])
      while (statement.step()) yield statement.get([])
    } finally {
      statement.finalize()
    }
  }

  all(query: SQLWrapper) {
    return Array.from(this.rows(query))
  }

  close() {
    this.connection.close()
  }
}

export default initSQLite
