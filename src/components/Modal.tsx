import {
  Dialog,
  useClose,
  DialogBackdrop,
  DialogPanel,
  Transition,
} from '@headlessui/react'
import { ChevronLeft, X } from 'lucide-react'
import ScrollArea from './ScrollArea'
import React, { Fragment, ReactNode } from 'react'

interface ModalProps {
  children: ReactNode
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
}

const Modal = ({ children, isOpen, setIsOpen }: ModalProps) => {
  return (
    <Transition show={isOpen} as={Fragment}>
      <Dialog
        className="fixed inset-0 z-30 flex items-end justify-center w-full p-2 sm:p-4 text-center sm:items-center"
        onClose={() => setIsOpen(false)}
      >
        <Transition.Child
          as={Fragment}
          enter="duration-300 ease-out"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="duration-200 ease-in"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <DialogBackdrop className="fixed inset-0 transition-all bg-black/90 focus:outline-none" />
        </Transition.Child>

        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="translate-y-4 opacity-0 sm:translate-y-0 sm:scale-95"
          enterTo="translate-y-0 opacity-100 sm:scale-100"
          leave="duration-200 ease-in"
          leaveFrom="translate-y-0 opacity-100 sm:scale-100"
          leaveTo="translate-y-4 opacity-0 sm:translate-y-0 sm:scale-95"
        >
          <DialogPanel className="w-full min-w-0 max-h-[95dvh] overflow-auto text-left align-bottom transition-all transform bg-black border border-white/15 rounded-[28px] shadow-xl sm:my-8 sm:align-center sm:max-w-lg">
            <div className="p-3 sm:p-5 text-gray-100">{children}</div>
          </DialogPanel>
        </Transition.Child>
      </Dialog>
    </Transition>
  )
}

export default Modal

type HeaderProps = {
  title: string
  subtitle?: string
  back?: () => void
  selecting?: boolean
  actions?: ReactNode
}

export function Header({
  title,
  subtitle,
  back,
  actions,
  selecting,
}: HeaderProps) {
  const close = useClose()
  return (
    <header className="flex items-center gap-1 mb-3">
      {back && (
        <button className="nav-action" aria-label="Back" onClick={back}>
          <ChevronLeft />
        </button>
      )}
      <Dialog.Title
        className="truncate flex-1 px-1 text-xl sm:text-2xl font-bold tracking-tight text-white"
        title={title}
      >
        {title}
        {subtitle && (
          <span className="block text-xs font-normal tracking-normal text-gray-400">
            {subtitle}
          </span>
        )}
      </Dialog.Title>
      {actions}
      {!selecting && (
        <button className="nav-action" aria-label="Close" onClick={close}>
          <X />
        </button>
      )}
    </header>
  )
}

export function LibraryView({
  children,
  ...header
}: HeaderProps & { children: ReactNode }) {
  return (
    <>
      <Header {...header} />
      <ScrollArea className="max-h-[67dvh] text-base [overflow-wrap:anywhere]">
        {children}
      </ScrollArea>
    </>
  )
}
