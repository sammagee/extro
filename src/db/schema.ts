import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// Only the columns needed by the reader. Extro never creates or migrates tables.
export const manifest = sqliteTable('Files', {
  id: text('fileID'),
  domain: text('domain'),
  path: text('relativePath'),
  flags: integer('flags'),
})

export const voicemail = sqliteTable('voicemail', {
  id: integer('ROWID'),
  sender: text('sender'),
  date: integer('date'),
  duration: integer('duration'),
  trashed: integer('trashed_date'),
})

export const addressBook = sqliteTable('ABPersonFullTextSearch_content', {
  phone: text('c16Phone'),
  first: text('c0First'),
  last: text('c1Last'),
})
