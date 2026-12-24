import initSqlJs, { SqlJsStatic } from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'

class SQL {
  private static instance: SqlJsStatic

  private constructor() {}

  public static async getInstance(): Promise<SqlJsStatic> {
    if (!SQL.instance) {
      SQL.instance = await initSqlJs({ locateFile: () => wasmUrl })
    }

    return SQL.instance
  }
}

export default SQL
