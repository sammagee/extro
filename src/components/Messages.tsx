import clsx from 'clsx'
import dayjs from 'dayjs'
import { memo, useContext, useLayoutEffect, useRef, useState } from 'react'

import PreferencesContext, {
  VisibilityMode,
} from '../contexts/PreferencesContext'
import Contact from '../models/Contact'
import Message from '../models/Message'
import MessageRepository from '../repositories/MessageRepository'
import Avatar from './Avatar'

export default function Messages({
  repository,
}: {
  repository: MessageRepository
}) {
  const container = useRef<HTMLDivElement>(null)
  const sentinel = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<Message[][]>([])

  useLayoutEffect(() => {
    const cursor = repository.pages()
    const first = cursor.next().value
    setPages(first ? [first.reverse()] : [])
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        const older = cursor.next().value
        if (!older) {
          observer.disconnect()
          return
        }
        older.reverse()
        setPages((current) => [older, ...current])
      },
      { root: container.current, rootMargin: '240px 0px 0px' }
    )
    observer.observe(sentinel.current!)
    return () => {
      observer.disconnect()
      cursor.return()
    }
  }, [repository])

  useLayoutEffect(() => {
    if (pages.length !== 1 || !container.current) return
    // Move focus off the removed conversation button without scrolling an
    // older row into view. In column-reverse the latest message is at zero.
    container.current.focus({ preventScroll: true })
    container.current.scrollTop = 0
  }, [pages.length])

  // A single bottom-aligned flex child keeps scrollTop relative to the newest
  // message. Prepending history above it leaves the reading position intact.
  return (
    <div
      id="messages"
      ref={container}
      tabIndex={0}
      className="mt-4 flex flex-col-reverse overflow-y-auto overscroll-contain [overflow-anchor:none]"
      style={{ maxHeight: 'min(48vh, 28rem)' }}
    >
      <div className="shrink-0">
        <div ref={sentinel} className="h-px" />
        {pages.map((page, i) => (
          <MessagePage
            key={page[0].id}
            messages={page}
            previousMessage={pages[i - 1]?.at(-1)}
            nextMessage={pages[i + 1]?.[0]}
          />
        ))}
      </div>
    </div>
  )
}

const MessagePage = memo(function MessagePage({
  messages,
  previousMessage,
  nextMessage,
}: {
  messages: Message[]
  previousMessage?: Message
  nextMessage?: Message
}) {
  const { visibilityMode } = useContext(PreferencesContext)
  const hidden = visibilityMode === VisibilityMode.Hidden
  const page = useRef<HTMLDivElement>(null)
  const [spacerHeight, setSpacerHeight] = useState<number>()

  useLayoutEffect(() => {
    const element = page.current!
    const observer = new IntersectionObserver(
      ([entry]) => {
        setSpacerHeight(entry.isIntersecting ? undefined : element.offsetHeight)
      },
      { root: element.parentElement!.parentElement, rootMargin: '480px 0px' }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={page} data-page={messages[0].id} style={{ height: spacerHeight }}>
      {spacerHeight === undefined &&
        messages.map((message, offset) => {
          const previous = messages[offset - 1] ?? previousMessage
          const next = messages[offset + 1] ?? nextMessage
          const startsGroup = !previous || !message.isFromSameContact(previous)
          const endsGroup = !next || !message.isFromSameContact(next)
          const sender =
            message.contact instanceof Contact
              ? message.contact.getFullName()
              : message.contact
          return (
            <div
              key={message.id}
              data-message={message.id}
              className={clsx(
                'flex items-end gap-2 pr-2',
                startsGroup ? 'pt-3' : 'pt-1',
                message.fromMe && 'justify-end'
              )}
            >
              {!message.fromMe && (
                <div className="w-8 shrink-0">
                  {endsGroup && (
                    <Avatar
                      contact={message.contact}
                      size="size-8"
                      disableTooltip={hidden}
                    />
                  )}
                </div>
              )}
              <div
                className={clsx(
                  'max-w-[80%] [overflow-wrap:anywhere]',
                  message.fromMe && 'text-right'
                )}
              >
                {startsGroup && (
                  <div className="px-2 text-xs text-gray-400">
                    <span className={clsx(hidden && 'blur-sm')}>{sender}</span>{' '}
                    ·{' '}
                    <time title={message.datetime}>
                      {dayjs(message.datetime).fromNow()}
                    </time>
                  </div>
                )}
                <p
                  className={clsx(
                    'rounded-2xl px-3 py-1 text-left whitespace-pre-wrap text-white',
                    hidden && 'blur-sm',
                    !message.fromMe
                      ? 'bg-gray-700'
                      : message.service === 'SMS'
                        ? 'bg-green-700'
                        : 'bg-blue-600'
                  )}
                >
                  {message.text || '[No text]'}
                </p>
              </div>
            </div>
          )
        })}
    </div>
  )
})
