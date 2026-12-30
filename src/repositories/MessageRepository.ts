import { attributedBody, messageText } from './messageBody'
import { sql as querySql } from 'drizzle-orm'
import parsePhoneNumberFromString from 'libphonenumber-js'
import { Database } from '../db/SQL'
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

  // Keep the sorted cursor between pages so SQLite only sorts the thread once.
  *pages(pageSize = Data.limit) {
    const query = querySql`
      SELECT message.ROWID, (SELECT id FROM handle WHERE ROWID = message.handle_id),
        ${querySql.raw(parseTimestamp('message.date'))}, message.is_from_me, message.text, message.service, ${attributedBody(this.db)}
      FROM message
      JOIN chat_message_join ON message.ROWID = chat_message_join.message_id
      JOIN chat ON chat.ROWID = chat_message_join.chat_id
      WHERE chat.chat_identifier = ${this.chatId}
      ORDER BY message.date DESC, message.ROWID DESC
    `
    const senders = new Map<string, Message['contact']>()
    let page: Message[] = []
    for (const [id, handle, date, fromMe, text, service, body] of this.db.rows(
      query
    )) {
      const sender = fromMe ? 'Me' : String(handle ?? 'Unknown')
      let contact = senders.get(sender)
      if (contact === undefined) {
        const number = fromMe
          ? undefined
          : parsePhoneNumberFromString(sender)?.number
        const key = sender.includes('@') ? sender.toLowerCase() : number
        contact = key ? (this.contacts[key] ?? sender) : sender
        senders.set(sender, contact)
      }
      page.push(
        new Message(
          String(id),
          contact,
          String(date),
          Boolean(fromMe),
          service as MessageService,
          messageText(text, body)
        )
      )
      if (page.length === pageSize) {
        yield page
        page = []
      }
    }
    if (page.length) yield page
  }
}
