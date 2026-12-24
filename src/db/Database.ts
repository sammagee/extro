import type { BackupFolder } from './BackupFolder'
import type { Sqlite3Static } from '@sqlite.org/sqlite-wasm'
import { Database as BackupDatabase } from './SQL'
import Locations from '../config/locations'

class Database {
  private constructor() {}

  public static async load(
    sql: Sqlite3Static,
    folder: BackupFolder,
    location: string
  ): Promise<BackupDatabase> {
    const file = await folder.getFile(Locations[location])
    const arrayBuffer = await file.arrayBuffer()

    return new BackupDatabase(sql, new Uint8Array(arrayBuffer))
  }
}

export default Database
