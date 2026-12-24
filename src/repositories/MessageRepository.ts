import parsePhoneNumberFromString from 'libphonenumber-js'
import type { Database } from 'sql.js'
import Data from '../config/data'
import Message, { MessageService } from '../models/Message'
import parseTimestamp from '../utils/datetime'
import type { ContactEntries } from './ContactRepository'

export default class MessageRepository {
  constructor(
    private db: Database,
    private contacts: ContactEntries,
    private chatId: string
  ) {}

  private static readonly source = `
    FROM message
    JOIN chat_message_join ON message.ROWID = chat_message_join.message_id
    JOIN chat ON chat.ROWID = chat_message_join.chat_id
    WHERE chat.chat_identifier = ?`;

  // Keep the sorted cursor between pages so SQLite only sorts the thread once.
  *pages() {
    const statement = this.db.prepare(
      `
      SELECT message.ROWID, (SELECT id FROM handle WHERE ROWID = message.handle_id),
        ${parseTimestamp('message.date')}, message.is_from_me, message.text, message.service
      ${MessageRepository.source}
      ORDER BY message.date DESC, message.ROWID DESC
    `,
      [this.chatId]
    )
    try {
      let page: Message[] = []
      while (statement.step()) {
        const [id, handle, date, fromMe, text, service] = statement.get()
        const sender = fromMe ? 'Me' : String(handle ?? 'Unknown')
        const number = fromMe
          ? undefined
          : parsePhoneNumberFromString(sender)?.number
        const contact = number ? (this.contacts[number] ?? sender) : sender
        page.push(
          new Message(
            String(id),
            contact,
            String(date),
            Boolean(fromMe),
            service as MessageService,
            String(text ?? '')
          )
        )
        if (page.length === Data.limit) {
          yield page
          page = []
        }
      }
      if (page.length) yield page
    } finally {
      statement.free()
    }
  }
}
