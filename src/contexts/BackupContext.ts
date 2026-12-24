import type { BackupFolder } from '../db/BackupFolder'
import { createContext } from 'react'
import { Sqlite3Static } from '@sqlite.org/sqlite-wasm'

export interface IBackupContext {
  sql: Sqlite3Static | null
  backupFolder: BackupFolder | null
}

const BackupContext = createContext<IBackupContext>({
  sql: null,
  backupFolder: null,
})

export default BackupContext
