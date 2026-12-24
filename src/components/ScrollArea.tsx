import clsx from 'clsx'
import { type ComponentProps, useLayoutEffect, useRef } from 'react'

export default function ScrollArea({
  children,
  className,
  ...props
}: ComponentProps<'div'>) {
  const top = useRef<HTMLSpanElement>(null)
  const bottom = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const viewport = top.current!.parentElement!.parentElement!
    const frame = viewport.parentElement!
    // Observe the content edges so reverse-order threads work without scroll handlers.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const edge = entry.target === top.current ? 'top' : 'bottom'
          frame.classList.toggle('fade-' + edge, !entry.isIntersecting)
        }
      },
      { root: viewport }
    )
    observer.observe(top.current!)
    observer.observe(bottom.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="scroll-frame">
      <div {...props} className={clsx('scroll-viewport', className)}>
        <div className="flow-root shrink-0">
          <span ref={top} aria-hidden className="absolute top-0 h-px w-px" />
          {children}
          <span
            ref={bottom}
            aria-hidden
            className="absolute bottom-0 h-px w-px"
          />
        </div>
      </div>
    </div>
  )
}
