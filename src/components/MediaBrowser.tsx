import {
  ChevronLeft,
  ChevronRight,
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

type Props = { folder: FileSystemDirectoryHandle; item: Entry }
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
      {!thumbnail && file && (
        <div className="flex flex-wrap gap-4 py-3 text-emerald-400">
          <button onClick={() => save(file, item.name)}>
            <Download className="inline mr-2" size={17} />
            Save original
          </button>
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

export default function MediaBrowser({
  folder,
  entries,
  photos,
}: {
  folder: FileSystemDirectoryHandle
  entries: Entry[]
  photos: boolean
}) {
  const [prefix, setPrefix] = useState('')
  const [selected, select] = useState<Entry>()
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const touch = useRef(0)
  const items = entries.filter((item) => item.path.startsWith(prefix))
  const folders = new Set<string>()
  const children: Entry[] = []
  for (const item of items) {
    const parts = item.path.slice(prefix.length).split('/')
    if (photos || parts.length === 1) children.push(item)
    else folders.add(parts[0])
  }
  const index = selected ? children.indexOf(selected) : -1
  const pageSize = 24
  function navigate(path: string) {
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
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {selected ? (
        <>
          <div className="flex justify-between text-emerald-400 py-2">
            <button
              onClick={() => {
                select(undefined)
                setError('')
              }}
            >
              <ChevronLeft className="inline" size={18} /> Back
            </button>
            <button
              className="disabled:opacity-40"
              disabled={!index}
              onClick={() => move(-1)}
            >
              Previous
            </button>
            <button
              className="disabled:opacity-40"
              disabled={index === children.length - 1}
              onClick={() => move(1)}
            >
              Next
            </button>
          </div>
          <div
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - touch.current
              if (Math.abs(dx) > 60) move(dx < 0 ? 1 : -1)
            }}
          >
            <h3 className="py-2 font-semibold">
              {selected.name}{' '}
              <span className="text-sm font-normal text-gray-400">
                {selected.date}
              </span>
            </h3>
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
                Save photo and video together
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {!photos && (
            <>
              {prefix && (
                <button
                  className="py-2 text-emerald-400"
                  onClick={() =>
                    navigate(
                      prefix
                        .split('/')
                        .slice(0, -2)
                        .map((p) => p + '/')
                        .join('')
                    )
                  }
                >
                  <ChevronLeft className="inline" size={18} /> Back
                </button>
              )}
              <div className="text-sm text-gray-400 mb-3">
                {prefix || 'App documents'}
              </div>
              <button
                className="inline-flex gap-2 items-center px-3 py-2 bg-emerald-400/10 rounded-xl mb-3 text-sm font-medium text-emerald-300"
                disabled={busy}
                onClick={() =>
                  download(items, prefix.split('/').at(-2) || 'Documents')
                }
              >
                <FileArchive size={17} />
                {busy ? 'Saving…' : 'Save folder as ZIP'}
              </button>
              {Array.from(folders).map((name) => (
                <button
                  className="flex items-center gap-3 w-full p-3 bg-gray-800 rounded-xl mb-1 hover:bg-gray-700 text-left"
                  key={name}
                  onClick={() => navigate(prefix + name + '/')}
                >
                  <Folder className="shrink-0 text-sky-300 fill-sky-400/40" />
                  <span className="flex-1">{name}</span>
                  <ChevronRight size={18} className="text-gray-400 shrink-0" />
                </button>
              ))}
            </>
          )}
          <div
            className={photos ? 'grid grid-cols-3 sm:grid-cols-4 gap-1.5' : ''}
          >
            {children
              .slice(page * pageSize, (page + 1) * pageSize)
              .map((item, i, list) => (
                <Fragment key={item.id}>
                  {photos &&
                    (!i ||
                      list[i - 1].date?.slice(0, 7) !==
                        item.date?.slice(0, 7)) && (
                      <h3 className="col-span-full font-semibold py-2">
                        {monthLabel(item)}
                      </h3>
                    )}
                  <button
                    aria-label={item.name}
                    title={[item.name, item.date].filter(Boolean).join(' · ')}
                    className={
                      photos
                        ? 'aspect-square overflow-hidden rounded-xl bg-gray-800 hover:brightness-110 transition'
                        : 'flex items-center gap-3 w-full p-3 bg-gray-800 rounded-xl mb-1 hover:bg-gray-700 text-left'
                    }
                    onClick={() => select(item)}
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
                        {fileIcon(item.name)}
                        <span className="flex-1">{item.name}</span>
                        <ChevronRight
                          size={18}
                          className="text-gray-400 shrink-0"
                        />
                      </>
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
    </>
  )
}
