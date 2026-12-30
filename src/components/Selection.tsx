import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { Circle, CircleCheck, Download, Eye, ListChecks, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'

export function useSelection<T extends { name?: string; title?: string }>(
  items: T[],
  open: (item: T) => void,
  exportItems: (items: T[]) => Promise<void>,
  label: string
) {
  const [chosen, setChosen] = useState<Set<T>>()
  const [target, setTarget] = useState<T>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const hold = useRef<{ timer: number; x: number; y: number } | null>(null)
  const cancel = () => {
    if (hold.current) window.clearTimeout(hold.current.timer)
    hold.current = null
  }
  useEffect(() => cancel, [])

  function toggle(item: T) {
    const next = new Set(chosen)
    if (next.has(item)) next.delete(item)
    else next.add(item)
    setChosen(next)
  }

  async function download(group: T[]) {
    setTarget(undefined)
    setBusy(true)
    setError('')
    try {
      await exportItems(group)
      setChosen(undefined)
    } catch {
      setError(
        'Couldn’t save this selection. Check that all items are available and the ZIP is under 256 MB.'
      )
    } finally {
      setBusy(false)
    }
  }

  function bind(item: T) {
    return {
      disabled: busy,
      'aria-pressed': chosen?.has(item),
      onClick: () => {
        if (target) return
        if (chosen) toggle(item)
        else open(item)
      },
      onContextMenu: (event: React.MouseEvent) => {
        event.preventDefault()
        if (!chosen && !busy) setTarget(item)
      },
      onPointerDown: (event: PointerEvent) => {
        cancel()
        if (!event.isPrimary || event.pointerType === 'mouse' || chosen || busy)
          return
        hold.current = {
          x: event.clientX,
          y: event.clientY,
          timer: window.setTimeout(() => setTarget(item), 550),
        }
      },
      onPointerCancel: cancel,
      onPointerMove: (event: PointerEvent) => {
        if (!hold.current) return
        const { x, y } = hold.current
        if (Math.hypot(event.clientX - x, event.clientY - y) > 10) cancel()
      },
      onPointerUp: cancel,
      onPointerLeave: cancel,
    }
  }

  const all = chosen?.size === items.length
  const actions = chosen ? (
    <>
      <button
        disabled={busy}
        className="nav-action"
        onClick={() => setChosen(new Set(all ? [] : items))}
      >
        {all ? 'None' : 'All'}
      </button>
      <button
        className="nav-action"
        title={label}
        aria-label={label}
        disabled={busy || !chosen.size}
        onClick={() => download([...chosen])}
      >
        <Download />
      </button>
      <button
        className="nav-action"
        aria-label="Cancel selection"
        disabled={busy}
        onClick={() => {
          setChosen(undefined)
          setError('')
        }}
      >
        <X />
      </button>
    </>
  ) : (
    items.length > 0 && (
      <button
        disabled={busy}
        className="nav-action"
        onClick={() => {
          setError('')
          setChosen(new Set())
        }}
      >
        Select
      </button>
    )
  )

  const menu = (
    <>
      {error && (
        <p role="alert" className="mb-2 text-sm text-red-300">
          {error}
        </p>
      )}
      {busy && <p role="status">Saving…</p>}
      {target && (
        <Dialog
          open
          onClose={() => setTarget(undefined)}
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
        >
          <DialogPanel className="w-full max-w-xs rounded-3xl bg-[#242426] p-2 text-white shadow-xl">
            <DialogTitle className="truncate p-3 text-sm text-gray-300">
              {target.name ?? target.title}
            </DialogTitle>
            <div className="flex flex-col border-t border-white/10 [&>button]:flex [&>button]:items-center [&>button]:gap-3 [&>button]:rounded-xl [&>button]:p-3 [&>button:hover]:bg-white/10 [&_svg]:size-5">
              <button
                onClick={() => {
                  setTarget(undefined)
                  open(target)
                }}
              >
                <Eye />
                Open
              </button>
              <button onClick={() => download([target])}>
                <Download />
                {label}
              </button>
              <button
                onClick={() => {
                  toggle(target)
                  setTarget(undefined)
                }}
              >
                <ListChecks />
                Select
              </button>
              <button onClick={() => setTarget(undefined)}>
                <X />
                Cancel
              </button>
            </div>
          </DialogPanel>
        </Dialog>
      )}
    </>
  )
  return { actions, menu, bind, chosen, busy }
}

export function SelectionMark({ checked }: { checked: boolean }) {
  return checked ? (
    <CircleCheck className="size-6 shrink-0 fill-blue-500 text-white" />
  ) : (
    <Circle className="size-6 shrink-0 text-white/60" />
  )
}
