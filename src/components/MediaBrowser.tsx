import { LibraryView } from './Modal'
import { useSelection, SelectionMark } from './Selection'
import type { BackupFolder } from '../db/BackupFolder'
import {
  ChevronLeft,
  ChevronRight,
  Search,
  CalendarDays,
  Grid3X3,
  Download,
  FileArchive,
  FileText,
  FileImage,
  FileAudio,
  FileVideo,
  Folder,
  Play,
} from 'lucide-react'
import { Fragment, useEffect, useRef, useState } from 'react'
import { archive, original, save, type Entry } from '../repositories/Library'

type Props = { folder: BackupFolder; item: Entry }
const mime: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  png: 'image/png',
  gif: 'image/gif',
  mov: 'video/quicktime',
  m4v: 'video/mp4',
  mp4: 'video/mp4',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  pdf: 'application/pdf',
  txt: 'text/plain',
  md: 'text/plain',
  csv: 'text/plain',
}

function fileIcon(name: string) {
  const extension = name.split('.').pop()!.toLowerCase()
  const kind = mime[extension]?.split('/')[0]
  if (kind === 'image' || ['heic', 'heif'].includes(extension))
    return <FileImage className="text-violet-300" />
  if (kind === 'audio') return <FileAudio className="text-amber-300" />
  if (kind === 'video') return <FileVideo className="text-rose-300" />
  if (extension === 'zip') return <FileArchive className="text-yellow-300" />
  return <FileText className="text-sky-300" />
}

const month = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
function monthLabel(item: Entry) {
  return item.date ? month.format(new Date(item.date)) : 'Undated'
}

// Decode one full-resolution image at a time and retain only small grid previews.
let pendingImage = Promise.resolve()
async function imagePreview(
  source: File,
  type: string,
  heic: boolean,
  thumbnail: boolean
) {
  const blob = heic
    ? await (
        await import('heic-to')
      ).heicTo({ blob: source, type: 'image/jpeg', quality: 0.9 })
    : source.slice(0, source.size, type)
  if (!thumbnail) return blob
  const bitmap = await createImageBitmap(blob)
  try {
    const canvas = new OffscreenCanvas(256, 256)
    const side = Math.min(bitmap.width, bitmap.height)
    canvas
      .getContext('2d')!
      .drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        256,
        256
      )
    return await canvas.convertToBlob()
  } finally {
    bitmap.close()
  }
}

function Preview({
  folder,
  item,
  thumbnail = false,
}: Props & { thumbnail?: boolean }) {
  const [file, setFile] = useState<File>()
  const [url, setUrl] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const extension = item.name.split('.').pop()!.toLowerCase()
  const heic = ['heic', 'heif'].includes(extension)
  const type = heic ? 'image/jpeg' : mime[extension]
  const unavailable = () => setError('Preview unavailable')
  useEffect(() => {
    let active = true
    let src = ''
    async function load() {
      const source = await original(folder, item)
      if (!active) return
      setFile(source)
      if (!type) return unavailable()
      if (type.startsWith('text/')) {
        setContent(
          (await source.slice(0, 100000).text()) +
            (source.size > 100000 ? '\n… Preview truncated' : '')
        )
        return
      }
      let blob = source.slice(0, source.size, type)
      if (type.startsWith('image/') && (thumbnail || heic)) {
        const task = pendingImage.then(async () => {
          if (active) blob = await imagePreview(source, type, heic, thumbnail)
        })
        pendingImage = task.catch(() => {})
        await task
      }
      if (!active) return
      src = URL.createObjectURL(blob)
      setUrl(src)
    }
    load().catch(() => setError('Could not open this item'))
    return () => {
      active = false
      if (src) URL.revokeObjectURL(src)
    }
  }, [folder, item, heic, type, thumbnail])
  const size = thumbnail
    ? 'w-full aspect-square object-cover'
    : 'w-full max-h-[36dvh] object-contain'
  return (
    <>
      {error ? (
        <span className="text-xs">{thumbnail ? item.name : error}</span>
      ) : type?.startsWith('text/') ? (
        <pre className="whitespace-pre-wrap">{content}</pre>
      ) : !url ? (
        <span className="text-xs">Loading…</span>
      ) : type.startsWith('image/') ? (
        <img className={size} src={url} alt={item.name} onError={unavailable} />
      ) : type.startsWith('video/') ? (
        <video
          className={size}
          src={url}
          muted={thumbnail}
          controls={!thumbnail}
          playsInline
          onError={unavailable}
        />
      ) : type.startsWith('audio/') ? (
        <audio controls src={url} onError={unavailable} />
      ) : (
        <object
          type="application/pdf"
          aria-label={item.name}
          className="w-full h-[36dvh]"
          data={url}
        >
          Preview unavailable
        </object>
      )}
      {!thumbnail && file && heic && (
        <div className="flex flex-wrap gap-4 py-3 text-emerald-400">
          {heic && url && (
            <a href={url} download={item.name.replace(/\.hei[cf]$/i, '.jpg')}>
              <Download className="inline mr-2" size={17} />
              Save JPEG
            </a>
          )}
        </div>
      )}
    </>
  )
}

function FileTile({ item, folder }: Props) {
  const [size, setSize] = useState('')
  const image = /\.(jpe?g|gif|png|webp|hei[cf])$/i.test(item.name)
  useEffect(() => {
    let active = true
    original(folder, item)
      .then((file) => {
        if (!active) return
        const formatter = new Intl.NumberFormat(undefined, {
          maximumFractionDigits: 1,
        })
        setSize(
          file.size < 1000
            ? file.size + ' bytes'
            : file.size < 1000000
              ? formatter.format(file.size / 1000) + ' KB'
              : formatter.format(file.size / 1000000) + ' MB'
        )
      })
      .catch(() => {
        if (active) setSize('Unavailable')
      })
    return () => {
      active = false
    }
  }, [item, folder])
  return (
    <>
      <span className="mx-auto flex size-16 sm:size-20 items-center justify-center overflow-hidden rounded-md [&>svg]:size-14">
        {image ? (
          <Preview thumbnail folder={folder} item={item} />
        ) : (
          fileIcon(item.name)
        )}
      </span>
      <span className="mt-2 line-clamp-2 text-sm leading-tight">
        {item.name}
      </span>
      <span className="text-xs text-gray-400">{size}</span>
    </>
  )
}

export default function MediaBrowser({
  folder,
  entries,
  photos,
}: {
  folder: BackupFolder
  entries: Entry[]
  photos: boolean
}) {
  const [search, setSearch] = useState('')
  const [groupMonths, setGroupMonths] = useState(false)
  const [prefix, setPrefix] = useState('')
  const [selected, select] = useState<Entry>()
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const touch = useRef(0)
  const query = search.trim().toLocaleLowerCase()
  const items = entries.filter((item) => item.path.startsWith(prefix))
  const folders = new Set<string>()
  const children: Entry[] = []
  for (const item of items) {
    const parts = item.path.slice(prefix.length).split('/')
    if (query) {
      if (item.name.toLocaleLowerCase().includes(query)) children.push(item)
    } else if (photos || parts.length === 1) children.push(item)
    else folders.add(parts[0])
  }
  const index = selected ? children.indexOf(selected) : -1
  const pageSize = 24
  function navigate(path: string) {
    setSearch('')
    setPrefix(path)
    setPage(0)
    setError('')
  }
  function move(delta: number) {
    const next = index + delta
    if (!children[next]) return
    select(children[next])
    setPage(Math.floor(next / pageSize))
  }
  async function download(group: Entry[], name: string) {
    setBusy(true)
    setError('')
    try {
      await archive(folder, group, name)
    } catch {
      setError(
        'Could not save the ZIP. Check that originals are available and total under 256 MB.'
      )
    } finally {
      setBusy(false)
    }
  }
  const companion =
    selected &&
    photos &&
    items.find(
      (item) =>
        item !== selected &&
        item.path.replace(/\.[^.]+$/, '') ===
          selected.path.replace(/\.[^.]+$/, '') &&
        /\.mov$/i.test(item.name) !== /\.mov$/i.test(selected.name)
    )
  const name = photos ? 'Photos' : prefix.split('/').at(-2) || 'Files'
  async function saveItems(group: Entry[]) {
    if (group.length === 1)
      save(await original(folder, group[0]), group[0].name)
    else await archive(folder, group, name)
  }
  const selection = useSelection(
    children,
    select,
    saveItems,
    'Save original' + (children.length > 1 ? 's' : '')
  )
  const { chosen } = selection
  function back() {
    setError('')
    if (selected) select(undefined)
    else
      navigate(
        prefix
          .split('/')
          .slice(0, -2)
          .map((part) => part + '/')
          .join('')
      )
  }
  return (
    <LibraryView
      selecting={!!chosen}
      key={selected?.id ?? prefix}
      title={chosen ? chosen.size + ' selected' : (selected?.name ?? name)}
      back={!chosen && (selected || prefix) ? back : undefined}
      actions={
        selected ? (
          <button
            aria-label="Save original"
            className="nav-action"
            onClick={() =>
              saveItems([selected]).catch(() =>
                setError('Original unavailable.')
              )
            }
          >
            <Download />
          </button>
        ) : (
          selection.actions
        )
      }
    >
      {selection.menu}
      {error && <p role="alert">{error}</p>}
      {selected ? (
        <>
          <div className="flex items-center justify-between text-sm text-gray-300 mb-2">
            <button
              className="nav-action"
              aria-label="Previous"
              disabled={!index}
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            {selected.date || index + 1 + ' / ' + children.length}
            <button
              className="nav-action"
              aria-label="Next"
              disabled={index === children.length - 1}
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - touch.current
              if (Math.abs(dx) > 60) move(dx < 0 ? 1 : -1)
            }}
          >
            {query && (
              <p className="mb-3 text-xs text-gray-400">{selected.path}</p>
            )}
            <Preview key={selected.id} folder={folder} item={selected} />
            {companion && (
              <button
                className="text-emerald-400"
                disabled={busy}
                onClick={() =>
                  download(
                    [selected, companion],
                    selected.name.replace(/\.[^.]+$/, '')
                  )
                }
              >
                <FileArchive className="inline mr-2" size={17} />
                Save pair as ZIP
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {photos ? (
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-semibold">
                {entries.length.toLocaleString()}{' '}
                {entries.length === 1 ? 'Item' : 'Items'}
              </span>
              <button
                className="rounded-full bg-white/10 p-2"
                aria-label={groupMonths ? 'Continuous grid' : 'Group by month'}
                onClick={() => setGroupMonths(!groupMonths)}
              >
                {groupMonths ? (
                  <Grid3X3 size={18} />
                ) : (
                  <CalendarDays size={18} />
                )}
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 mb-3">
                {!chosen && (
                  <button
                    className="nav-action"
                    disabled={busy}
                    aria-label="Save folder as ZIP"
                    onClick={() =>
                      download(items, prefix.split('/').at(-2) || 'Documents')
                    }
                  >
                    <FileArchive /> {busy ? 'Saving…' : 'Save folder'}
                  </button>
                )}
              </div>
              <label className="flex items-center gap-2 px-4 py-2 bg-[#1c1c1e] rounded-full text-gray-400 mb-5 focus-within:ring-2">
                <Search size={19} />
                <input
                  disabled={!!chosen || selection.busy}
                  type="search"
                  aria-label="Search files"
                  placeholder="Search"
                  className="min-w-0 flex-1 text-white outline-none"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(0)
                  }}
                />
              </label>
              {query && !children.length && <p>No matching files</p>}
            </>
          )}
          <div
            className={
              photos
                ? 'grid grid-cols-3 gap-0.5'
                : 'grid grid-cols-3 gap-x-3 gap-y-6 items-start'
            }
          >
            {!chosen &&
              Array.from(folders, (name) => (
                <button
                  key={name}
                  className="min-w-0 hover:brightness-110"
                  title={name}
                  onClick={() => navigate(prefix + name + '/')}
                >
                  <span className="flex items-center justify-center mx-auto size-16 sm:size-20">
                    <Folder
                      className="size-full text-sky-300 fill-sky-400"
                      strokeWidth={1}
                    />
                  </span>
                  <span className="line-clamp-2 mt-2 text-sm leading-tight">
                    {name}
                  </span>
                </button>
              ))}
            {children
              .slice(page * pageSize, (page + 1) * pageSize)
              .map((item, i, list) => (
                <Fragment key={item.id}>
                  {photos &&
                    groupMonths &&
                    (!i || monthLabel(list[i - 1]) !== monthLabel(item)) && (
                      <h3 className="col-span-full font-semibold py-2">
                        {monthLabel(item)}
                      </h3>
                    )}
                  <button
                    aria-label={query ? item.path : item.name}
                    title={[item.name, item.date].filter(Boolean).join(' · ')}
                    className={
                      photos
                        ? 'selectable aspect-square overflow-hidden rounded-[2px] bg-gray-800 hover:brightness-110 transition'
                        : 'selectable min-w-0 hover:brightness-110'
                    }
                    {...selection.bind(item)}
                  >
                    {photos ? (
                      <>
                        <Preview thumbnail item={item} folder={folder} />
                        {/\.(mov|mp4|m4v)$/i.test(item.name) && (
                          <Play
                            size={22}
                            className="absolute bottom-2 left-2 p-1 bg-black/50 rounded-full fill-white text-white pointer-events-none"
                          />
                        )}
                      </>
                    ) : (
                      <>
                        <FileTile folder={folder} item={item} />
                        {query && (
                          <span className="block text-xs text-gray-400">
                            {item.path.slice(0, item.path.lastIndexOf('/'))}
                          </span>
                        )}
                      </>
                    )}
                    {chosen && (
                      <span className="absolute top-1 right-1 rounded-full bg-black/50 pointer-events-none">
                        <SelectionMark checked={chosen.has(item)} />
                      </span>
                    )}
                  </button>
                </Fragment>
              ))}
          </div>
          {children.length > pageSize && (
            <div className="flex justify-between py-3 text-emerald-400">
              <button disabled={!page} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              {page + 1} / {Math.ceil(children.length / pageSize)}
              <button
                disabled={(page + 1) * pageSize >= children.length}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </LibraryView>
  )
}
