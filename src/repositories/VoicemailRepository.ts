import { desc, sql } from 'drizzle-orm'
import { voicemail } from '../db/schema'
import { queryBuilder } from '../db/SQL'
import parsePhoneNumberFromString from 'libphonenumber-js'
import type { Database as BackupDatabase } from '../db/SQL'
import Data from '../config/data'
import Voicemail from '../models/Voicemail'
import { ContactEntries } from './ContactRepository'
import { Repository } from './Repository'

class VoicemailRepository implements Repository<Voicemail[]> {
  private voicemails: Voicemail[] = []
  private db: BackupDatabase
  private contacts: ContactEntries

  constructor(db: BackupDatabase, contacts: ContactEntries) {
    this.db = db
    this.contacts = contacts
  }

  public async getAll(page: number = 0): Promise<Voicemail[]> {
    const query = queryBuilder
      .select({
        id: voicemail.id,
        sender: voicemail.sender,
        date: sql`datetime(${voicemail.date}, 'unixepoch')`,
        duration: voicemail.duration,
        trashed: voicemail.trashed,
      })
      .from(voicemail)
      .orderBy(desc(voicemail.date))
      .limit(Data.limit)
      .offset(Data.limit * page)
    const voicemailsTemp = this.db.all(query)
    this.voicemails = await Promise.all(
      voicemailsTemp.map(async (voicemail) => {
        const index = parsePhoneNumberFromString(
          voicemail[1]?.toString() || ''
        )?.number.toString()
        const contact = index
          ? this.contacts[index] || (voicemail[1] as string)
          : (voicemail[1] as string)

        return new Voicemail(
          voicemail[0]?.toString() || '',
          contact,
          voicemail[2]?.toString() || '',
          parseInt(voicemail[3]?.toString() || '0'),
          Boolean(voicemail[4])
        )
      })
    )

    return this.voicemails
  }
}

export default VoicemailRepository
