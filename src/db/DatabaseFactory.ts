import type { BackupFolder } from './BackupFolder'
import type { Sqlite3Static } from '@sqlite.org/sqlite-wasm'
import { Database as BackupDatabase } from './SQL'
import Database from './Database'

class DatabaseFactory {
  private constructor() {}

  public static async create(
    sql: Sqlite3Static,
    folder: BackupFolder,
    location: string
  ): Promise<BackupDatabase> {
    return await Database.load(sql, folder, location)
  }
}

export default DatabaseFactory
