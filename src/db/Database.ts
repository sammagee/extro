import type { Sqlite3Static } from '@sqlite.org/sqlite-wasm'
import { Database as BackupDatabase } from './SQL'
import Locations from '../config/locations'
import { readFileAsync } from '../utils/file'

class Database {
  private constructor() {}

  public static async load(
    sql: Sqlite3Static,
    folder: FileSystemDirectoryHandle,
    location: string
  ): Promise<BackupDatabase> {
    const dirHandle = await folder.getDirectoryHandle(
      Locations[location].slice(0, 2)
    )
    const fileHandle = await dirHandle.getFileHandle(Locations[location])
    const file = await fileHandle.getFile()
    const arrayBuffer = await readFileAsync(file)

    return new BackupDatabase(sql, new Uint8Array(arrayBuffer))
  }
}

export default Database
