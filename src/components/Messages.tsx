import ScrollArea from './ScrollArea'
import clsx from 'clsx'
import dayjs from 'dayjs'
import {
  memo,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import PreferencesContext, {
  VisibilityMode,
} from '../contexts/PreferencesContext'
import Contact from '../models/Contact'
import Message from '../models/Message'
import MessageRepository from '../repositories/MessageRepository'
import Avatar from './Avatar'

type ObservePage = (
  element: HTMLDivElement,
  resize: (height?: number) => void
) => () => void

export default function Messages({
  repository,
}: {
  repository: MessageRepository
}) {
  const container = useRef<HTMLDivElement>(null)
  // Share one observer across the thread, including offscreen spacers.
  const visibility = useRef<IntersectionObserver | null>(null)
  const resizePages = useRef(new Map<Element, (height?: number) => void>())
  const observePage = useCallback<ObservePage>((element, resize) => {
    const callbacks = resizePages.current
    const observer = (visibility.current ??= new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          callbacks.get(entry.target)?.(
            entry.isIntersecting ? undefined : entry.boundingClientRect.height
          )
        }
      },
      { root: container.current, rootMargin: '800px 0px 360px' }
    ))
    callbacks.set(element, resize)
    observer.observe(element)
    return () => {
      callbacks.delete(element)
      observer.unobserve(element)
    }
  }, [])

  const previousHeight = useRef(0)
  const pageObserver = useRef<IntersectionObserver | null>(null)
  const sentinel = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<Message[][]>([])

  useLayoutEffect(() => {
    // Keep each prepend small enough to fit between high-refresh frames.
    previousHeight.current = 0
    const cursor = repository.pages(5)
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
        observer.disconnect()
        previousHeight.current = container.current!.scrollHeight
        older.reverse()
        setPages((current) => [older, ...current])
      },
      { root: container.current, rootMargin: '720px 0px 0px' }
    )
    pageObserver.current = observer
    return () => {
      pageObserver.current = null
      observer.disconnect()
      cursor.return()
    }
  }, [repository])

  useLayoutEffect(() => {
    const viewport = container.current
    if (!viewport || !pages.length) return
    if (pages.length === 1) {
      viewport.focus({ preventScroll: true })
      viewport.scrollTop = viewport.scrollHeight
    } else {
      // Compensate for the new rows before paint. Reverse flex scrolling
      // can also move the wheel animation target when the origin shifts.
      viewport.scrollTop += viewport.scrollHeight - previousHeight.current
    }
    // A short page can leave the sentinel inside the prefetch margin.
    pageObserver.current?.observe(sentinel.current!)
  }, [pages])

  return (
    <ScrollArea
      id="messages"
      ref={container}
      tabIndex={0}
      className="mt-4 [overflow-anchor:none]"
      style={{ maxHeight: 'min(48vh, 28rem)' }}
    >
      <div ref={sentinel} className="h-px" />
      {pages.map((page, i) => (
        <MessagePage
          key={page[0].id}
          observePage={observePage}
          messages={page}
          previousMessage={pages[i - 1]?.at(-1)}
          nextMessage={pages[i + 1]?.[0]}
        />
      ))}
    </ScrollArea>
  )
}

const MessagePage = memo(function MessagePage({
  observePage,
  messages,
  previousMessage,
  nextMessage,
}: {
  observePage: ObservePage
  messages: Message[]
  previousMessage?: Message
  nextMessage?: Message
}) {
  const { visibilityMode } = useContext(PreferencesContext)
  const hidden = visibilityMode === VisibilityMode.Hidden
  const page = useRef<HTMLDivElement>(null)
  const [spacerHeight, setSpacerHeight] = useState<number>()

  useLayoutEffect(
    () => observePage(page.current!, setSpacerHeight),
    [observePage]
  )

  return (
    <div
      ref={page}
      data-page={messages[0].id}
      style={{ height: spacerHeight, contain: 'layout style' }}
    >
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
                'flex items-end gap-2 pb-1',
                startsGroup && 'pt-3',
                message.fromMe && 'justify-end'
              )}
            >
              {!message.fromMe && (
                <div className="w-8 shrink-0">
                  {endsGroup && (
                    <Avatar
                      contact={message.contact}
                      size="size-8"
                      disableTooltip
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
                  <div className="px-3 pb-1 text-xs text-gray-400">
                    <span className={clsx(hidden && 'blur-sm')}>{sender}</span>{' '}
                    ·{' '}
                    <time title={message.datetime}>
                      {dayjs(message.datetime).fromNow()}
                    </time>
                  </div>
                )}
                <p
                  className={clsx(
                    'message-bubble text-left whitespace-pre-wrap text-white',
                    endsGroup && 'has-tail',
                    message.fromMe && 'sent',
                    hidden && 'blur-sm',
                    message.fromMe && message.service === 'SMS' && 'sms'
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
