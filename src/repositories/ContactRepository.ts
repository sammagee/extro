import { addressBook } from '../db/schema'
import { queryBuilder } from '../db/SQL'
import { findPhoneNumbersInText } from 'libphonenumber-js'
import isEmpty from 'lodash/isEmpty'
import type { Database as BackupDatabase } from '../db/SQL'
import Contact from '../models/Contact'
import { Repository } from './Repository'

export type ContactEntries = Record<string, Contact>

class ContactRepository implements Repository<ContactEntries> {
  private contacts: ContactEntries = {}
  private db: BackupDatabase

  constructor(db: BackupDatabase) {
    this.db = db
  }

  public async getAll(): Promise<ContactEntries> {
    if (!isEmpty(this.contacts)) return this.contacts

    const results = this.db.all(queryBuilder.select().from(addressBook))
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

    return this.contacts
  }
}

export default ContactRepository
