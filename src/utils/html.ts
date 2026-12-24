import Contact from '../models/Contact'
import MessageRepository from '../repositories/MessageRepository'

export function downloadHtml(
  name: string,
  repository: MessageRepository,
  hidden: boolean
) {
  const row = document.createElement('article')
  const label = document.createElement('small')
  const body = document.createElement('p')
  row.append(label, body)
  const pages: string[] = []
  for (const page of repository.pages()) {
    pages.push(
      page
        .reverse()
        .map((message) => {
          const sender =
            message.contact instanceof Contact
              ? message.contact.getFullName()
              : message.contact
          row.className = message.fromMe ? 'outgoing' : 'incoming'
          label.textContent = sender + ' · ' + message.datetime
          body.textContent = message.text || '[No text]'
          return row.outerHTML
        })
        .join('')
    )
  }
  const html = new Blob(
    [
      `<!doctype html><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Extro conversation</title>
    <style>
      body { max-width:42rem; margin:auto; padding:1rem; font:16px system-ui; overflow-wrap:anywhere }
      article { width:fit-content; max-width:80%; margin-bottom:1rem }
      p { margin:.25rem 0; padding:.5rem 1rem; background:#eee; border-radius:1rem; white-space:pre-wrap }
      .outgoing { margin-left:auto }
      .outgoing p { color:white; background:#185fc4 }
      ${hidden ? 'article { filter: blur(8px) }' : ''}
    </style>`,
      ...pages.reverse(),
    ],
    { type: 'text/html;charset=utf-8' }
  )
  const link = document.createElement('a')
  link.download = hidden
    ? 'Conversation.html'
    : 'Conversation_' + name + '.html'
  link.href = URL.createObjectURL(html)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
