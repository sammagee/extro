import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  Transition,
} from '@headlessui/react'
import React, { Fragment, ReactNode } from 'react'

interface ModalProps {
  actions?: ReactNode
  children: ReactNode
  icon?: ReactNode
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
  title: string
}

const Modal = ({
  actions,
  children,
  icon,
  isOpen,
  setIsOpen,
  title,
}: ModalProps) => {
  return (
    <Transition show={isOpen} as={Fragment}>
      <Dialog
        className="fixed inset-0 z-30 flex items-end justify-center w-full min-h-screen p-4 text-center sm:items-center"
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
          <DialogPanel className="w-full text-left align-bottom transition-all transform bg-black border border-white/15 rounded-[28px] shadow-xl sm:my-8 sm:align-center sm:max-w-lg">
            <div className="p-4 sm:p-6">
              <div className="min-w-0">
                <header className="flex items-center">
                  <Dialog.Title className="flex items-center text-3xl font-bold tracking-tight leading-tight text-white">
                    {icon && <span className="mr-2 text-gray-400">{icon}</span>}
                    {title}
                  </Dialog.Title>
                </header>

                <div className="mt-3 text-gray-400">{children}</div>
              </div>
            </div>

            {actions && (
              <div className="flex flex-row-reverse items-center justify-start px-4 py-2 border-t border-white/10 sm:px-6 sm:py-3">
                {actions}
              </div>
            )}
          </DialogPanel>
        </Transition.Child>
      </Dialog>
    </Transition>
  )
}

export default Modal
