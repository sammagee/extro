import { sql } from 'drizzle-orm'
import { addressBook } from '../db/schema'
import { queryBuilder } from '../db/SQL'
import { findPhoneNumbersInText } from 'libphonenumber-js'
import isEmpty from 'lodash/isEmpty'
import type { Database as BackupDatabase } from '../db/SQL'
import Contact from '../models/Contact'
import { Repository } from './Repository'

export type ContactEntries = Record<string, Contact>

class ContactRepository implements Repository<ContactEntries> {
  private contacts: ContactEntries = Object.create(null)
  private db: BackupDatabase

  constructor(db: BackupDatabase) {
    this.db = db
  }

  public async getAll(): Promise<ContactEntries> {
    if (!isEmpty(this.contacts)) return this.contacts

    const columns = this.db
      .all(sql`PRAGMA table_info(ABPersonFullTextSearch_content)`)
      .map((row) => row[1])
    const results = ['c16Phone', 'c0First', 'c1Last'].every((name) =>
      columns.includes(name)
    )
      ? this.db.all(queryBuilder.select().from(addressBook))
      : []
    results.forEach((result) => {
      if (result[0]) {
        const phoneNums = findPhoneNumbersInText(result?.[0].toString())

        phoneNums.forEach((phoneNum) => {
          const index = phoneNum.number.number.toString()

          this.contacts[index] = new Contact(
            result?.[1]?.toString() || '',
            result?.[2]?.toString() || ''
          )
        })
      }
    })

    // The full-text index alone does not reliably identify a photo owner.
    const person = this.db
      .all(sql`PRAGMA table_info(ABPerson)`)
      .map((row) => row[1])
    const handles = this.db
      .all(sql`PRAGMA table_info(ABMultiValue)`)
      .map((row) => row[1])
    if (
      ['First', 'Last'].every((name) => person.includes(name)) &&
      ['record_id', 'property', 'value'].every((name) => handles.includes(name))
    ) {
      for (const [id, first, last, property, value] of this.db.rows(sql`
        SELECT p.ROWID,p.First,p.Last,m.property,m.value FROM ABPerson p
        JOIN ABMultiValue m ON m.record_id=p.ROWID WHERE m.property IN (3,4)
      `)) {
        if (typeof value !== 'string') continue
        const keys =
          property === 4
            ? [value.toLowerCase()]
            : findPhoneNumbersInText(value).map((match) => match.number.number)
        for (const key of keys) {
          this.contacts[key] = new Contact(
            String(first || last ? first || '' : key),
            String(last || ''),
            Number(id)
          )
        }
      }
    }
    return this.contacts
  }
}

export default ContactRepository
