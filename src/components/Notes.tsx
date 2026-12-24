import { sql as querySql } from 'drizzle-orm'
import {
  ChevronLeft,
  Circle,
  CircleCheck,
  Download,
  Paperclip,
} from 'lucide-react'
import { snapshot } from '../db/snapshot'
import { useEffect, useRef, useState } from 'react'
import { Database } from '../db/SQL'
import { decodeNote, noteList } from '../repositories/Notes'
import { original, save } from '../repositories/Library'
import type { BrowserProps } from './LibraryBrowser'

type Note = ReturnType<typeof noteList>[number]

export default function Notes({ sql, folder, library }: BrowserProps) {
  const database = useRef<Database | null>(null)
  const body = useRef<HTMLDivElement>(null)
  const [result, setResult] = useState<{ list: Note[]; incomplete: boolean }>()
  const [group, setGroup] = useState('')
  const [note, setNote] = useState<Note>()
  const [content, setContent] = useState<ReturnType<typeof decodeNote>>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    async function load() {
      const file = await original(folder, library.notes!)
      const data = await file.arrayBuffer()
      const log = library.notesLog
      const { bytes, incomplete } = await snapshot(
        data,
        log
          ? async () => (await original(folder, log)).arrayBuffer()
          : undefined
      )
      if (!active) return
      database.current = new Database(sql, bytes)
      setResult({ list: noteList(database.current), incomplete })
    }
    load().catch(() => setError('Could not read this Notes database.'))
    return () => {
      active = false
      database.current?.close()
      database.current = null
    }
  }, [sql, folder, library])

  function open(item: Note) {
    setNote(item)
    setError('')
    setContent(undefined)
    if (item.locked) return setError('Locked note')
    try {
      const data = database.current!.all(
        querySql`SELECT ZDATA FROM ZICNOTEDATA WHERE Z_PK=${item.id}`
      )[0][0]
      if (!(data instanceof Uint8Array)) throw new Error()
      setContent(decodeNote(data, library.assets, database.current!))
    } catch {
      setError('This note format is unavailable.')
    }
  }

  async function exportHtml() {
    if (!body.current || !note || !content) return
    const copy = body.current.cloneNode(true) as HTMLElement
    try {
      for (const button of copy.querySelectorAll('button')) {
        const item = content.runs[Number(button.dataset.index)].asset!
        const file = await original(folder, item)
        const link = document.createElement('a')
        link.download = item.name
        link.textContent = item.name
        link.href = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = reject
          reader.readAsDataURL(
            file.slice(0, file.size, 'application/octet-stream')
          )
        })
        button.replaceWith(link)
      }
      save(
        new Blob(
          [
            '<!doctype html><meta charset="utf-8"><style>svg{vertical-align:middle;margin-right:6px}body{font:18px/1.6 system-ui;max-width:42rem;margin:3rem auto;white-space:pre-wrap;overflow-wrap:anywhere}</style><body>',
            copy.innerHTML,
          ],
          { type: 'text/html' }
        ),
        note.title + '.html'
      )
    } catch {
      setError('Could not include all attachments.')
    }
  }

  if (!result) return <p>{error || 'Opening Notes…'}</p>
  const { list, incomplete } = result
  const warning = incomplete && (
    <p role="status">
      Couldn’t read the Notes change log. Recent edits may be missing.
    </p>
  )
  if (!list.length)
    return (
      <>
        {warning}
        <p>No notes found.</p>
      </>
    )
  const folders = new Map(list.map((item) => [item.folderId, item.folder]))
  const labels = new Set<string>()
  for (const [id, name] of folders) {
    let label = name
    let number = 2
    while (labels.has(label)) label = name + ' (' + number++ + ')'
    labels.add(label)
    folders.set(id, label)
  }
  if (!note) {
    const visible = list.filter((item) => !group || item.folderId === group)
    function sectionTitle(item: Note) {
      if (item.pinned) return 'Pinned'
      if (!item.date) return 'Undated'
      return item.date.toLocaleDateString(undefined, {
        month: 'long',
        year:
          item.date.getFullYear() === new Date().getFullYear()
            ? undefined
            : 'numeric',
      })
    }
    const sections = new Map<string, Note[]>()
    for (const item of visible) {
      const title = sectionTitle(item)
      const section = sections.get(title)
      if (section) section.push(item)
      else sections.set(title, [item])
    }
    return (
      <>
        {warning}
        <div className="flex justify-between items-center mb-4">
          <span className="text-gray-400 text-sm">
            {visible.length} {visible.length === 1 ? 'Note' : 'Notes'}
          </span>
          <select
            aria-label="Folder"
            className="max-w-[65%] bg-[#1c1c1e] rounded-full px-3 py-1.5 text-sm text-yellow-300"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            <option value="">All folders</option>
            {Array.from(folders).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        {Array.from(sections, ([heading, items]) => (
          <section className="mb-6" key={heading}>
            <h3 className="font-semibold text-xl mb-2">{heading}</h3>
            <div className="overflow-hidden bg-[#1c1c1e] rounded-3xl">
              {items.map((item) => (
                <button
                  key={item.id}
                  className="block w-full pl-6 text-left hover:bg-white/5 focus-visible:-outline-offset-2 last:[&>span]:border-b-0"
                  onClick={() => open(item)}
                >
                  <span className="block border-b border-white/15 py-2.5 pr-4">
                    <strong className="block truncate font-semibold">
                      {item.title}
                    </strong>
                    <span className="block truncate text-sm text-[#a1a1a6]">
                      {item.date?.toLocaleDateString(undefined, {
                        dateStyle: 'short',
                      })}{' '}
                      {item.locked ? 'Locked' : item.snippet}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </>
    )
  }
  return (
    <>
      <button
        className="text-yellow-300 py-3"
        onClick={() => setNote(undefined)}
      >
        <ChevronLeft size={18} className="inline" /> Notes
      </button>
      {warning}
      {error && <p role="alert">{error}</p>}
      {content && (
        <>
          <div ref={body} className="whitespace-pre-wrap">
            {content.runs.map((run, i) => (
              <span
                key={i}
                style={{
                  fontWeight: run.bold ? 'bold' : undefined,
                  fontStyle: run.italic ? 'italic' : undefined,
                }}
              >
                {run.checked !== undefined && (
                  <span
                    role="img"
                    aria-label={run.checked ? 'Checked' : 'Unchecked'}
                    className="inline-block align-middle mr-2 text-yellow-300"
                  >
                    <span style={{ fontSize: 0 }}>
                      {run.checked ? '☑ ' : '☐ '}
                    </span>
                    {run.checked ? (
                      <CircleCheck size={18} />
                    ) : (
                      <Circle size={18} />
                    )}
                  </span>
                )}
                {run.text}
                {run.asset && (
                  <button
                    data-index={i}
                    className="text-yellow-300"
                    onClick={() =>
                      original(folder, run.asset!)
                        .then((file) => save(file, run.asset!.name))
                        .catch(() => setError('Attachment missing'))
                    }
                  >
                    <Paperclip size={16} className="inline mr-1" />
                    {run.asset.name}
                  </button>
                )}
              </span>
            ))}
            {content.remainder}
          </div>
          <div className="flex flex-wrap gap-4 text-yellow-300 py-4">
            <button
              onClick={() => {
                const text =
                  content.runs
                    .map((run) => {
                      const mark =
                        run.checked === undefined
                          ? ''
                          : run.checked
                            ? '- [x] '
                            : '- [ ] '
                      return mark + run.text + (run.asset?.name ?? '')
                    })
                    .join('') + content.remainder
                save(
                  new Blob([text], { type: 'text/markdown' }),
                  note.title + '.md'
                )
              }}
            >
              <Download size={16} className="inline mr-1" />
              Save Markdown
            </button>
            <button onClick={exportHtml}>
              <Download size={16} className="inline mr-1" />
              Save HTML with files
            </button>
          </div>
        </>
      )}
    </>
  )
}
