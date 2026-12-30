import { attributedBody, messageText } from './messageBody'
import { sql as querySql } from 'drizzle-orm'
import parsePhoneNumberFromString from 'libphonenumber-js'
import type { Database as BackupDatabase } from '../db/SQL'
import Data from '../config/data'
import Contact from '../models/Contact'
import Conversation from '../models/Conversation'
import { ContactEntries } from './ContactRepository'
import { Repository } from './Repository'

class ConversationRepository implements Repository<Conversation[]> {
  private conversations: Conversation[] = []
  private db: BackupDatabase
  private contacts: ContactEntries

  constructor(db: BackupDatabase, contacts: ContactEntries) {
    this.db = db
    this.contacts = contacts
  }

  public async getAll(page: number = 0): Promise<Conversation[]> {
    const query = querySql`
      WITH latest AS (
        SELECT chat.chat_identifier, chat.ROWID AS chat_id, message.ROWID AS message_id,
          ROW_NUMBER() OVER (PARTITION BY chat.chat_identifier ORDER BY message.date DESC, message.ROWID DESC) AS position
        FROM message
        JOIN chat_message_join ON message.ROWID = chat_message_join.message_id
        JOIN chat ON chat.ROWID = chat_message_join.chat_id
      )
      SELECT latest.chat_identifier,
        (SELECT GROUP_CONCAT(handle.id)
          FROM handle JOIN chat_handle_join ON handle.ROWID = chat_handle_join.handle_id
          WHERE chat_handle_join.chat_id = latest.chat_id),
        message.date, message.is_from_me, message.text, ${attributedBody(this.db)}
      FROM latest JOIN message ON message.ROWID = latest.message_id
      WHERE latest.position = 1
      ORDER BY message.date DESC, message.ROWID DESC
      LIMIT ${Data.limit} OFFSET ${Data.limit * page}
    `
    const conversationsTemp = this.db.all(query)

    this.conversations = await Promise.all(
      conversationsTemp.map(async (conversation) => {
        const handles = String(conversation[1] || conversation[0]).split(',')
        const contacts = handles.map((handle) => {
          const index = parsePhoneNumberFromString(handle)?.number.toString()

          return (
            this.contacts[
              handle.includes('@') ? handle.toLowerCase() : (index ?? '')
            ] || handle
          )
        })
        const contactNames = contacts.map((contact) =>
          contact instanceof Contact
            ? `${contact.firstName} ${contact.lastName}`.trim()
            : contact
        )
        const displayName =
          contactNames.length > 1
            ? `${contactNames.slice(0, -1).join(', ')} & ${contactNames.slice(
                -1
              )}`
            : contactNames[0]

        return new Conversation(
          conversation[0]?.toString() || '',
          displayName,
          contacts,
          conversation[2]?.toString() || '',
          Boolean(conversation[3]),
          messageText(conversation[4], conversation[5])
        )
      })
    )

    return this.conversations
  }
}

export default ConversationRepository
