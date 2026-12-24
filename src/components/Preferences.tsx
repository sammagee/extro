import { SlidersVertical, FileText, Video, EyeOff, Eye } from 'lucide-react'
import { Popover, Transition } from '@headlessui/react'
import React, { Fragment, useContext } from 'react'
import PreferencesContext, {
  InstructionMode,
  VisibilityMode,
} from '../contexts/PreferencesContext'
import Toggle from './Toggle'
import Tooltip from './Tooltip'

const Preferences = () => {
  const {
    instructionMode,
    setInstructionMode,
    visibilityMode,
    setVisibilityMode,
  } = useContext(PreferencesContext)

  return (
    <>
      <Popover className="relative">
        <>
          <Tooltip content="Preferences" placement="left">
            <Popover.Button
              aria-label="Preferences"
              className="flex items-center justify-center w-10 h-10 space-x-2 font-medium text-gray-400 transition-colors rounded-full -right-1 hover:bg-gray-800 duration-250 focus:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-800 focus:ring-offset-gray-900"
            >
              <SlidersVertical className="w-5 h-5 text-gray-600" />
            </Popover.Button>
          </Tooltip>

          <Transition
            as={Fragment}
            enter="transition ease-out duration-200 origin-bottom-right"
            enterFrom="opacity-0 scale-95 translate-y-1"
            enterTo="opacity-100 scale-100 translate-y-0"
            leave="transition ease-in duration-150 origin-bottom-right"
            leaveFrom="opacity-100 scale-100 translate-y-0"
            leaveTo="opacity-0 scale-95 translate-y-1"
          >
            <Popover.Panel className="absolute z-10 w-screen max-w-sm px-8 mb-5 -right-12 bottom-full">
              <span className="absolute w-4 h-4 transform rotate-45 z-10 bg-gray-800 rounded-sm -bottom-1.5 right-14" />

              <div className="overflow-hidden rounded-lg shadow-lg">
                <div className="p-6 bg-gray-800">
                  <h3 className="m-0 text-lg font-semibold leading-none text-gray-400">
                    Preferences
                  </h3>

                  <div className="mt-4 text-gray-400">
                    <Tooltip content="Coming Soon" placement="bottom">
                      <div className="flex items-start justify-between space-x-3 opacity-50">
                        <div>
                          <strong className="m-0 text-base font-semibold leading-none">
                            Instructions
                          </strong>

                          <p className="m-0 mt-1 text-xs text-gray-500">
                            By default, instructions are shown as text. If you
                            prefer visual instructions, you may switch this on
                            to Video mode.
                          </p>
                        </div>

                        <Toggle
                          on={instructionMode === InstructionMode.Video}
                          disabled
                          offLabel="Change to Text Instructions"
                          onLabel="Change to Video Instructions"
                          offIcon={<FileText size={14} />}
                          onIcon={<Video size={14} />}
                          onChange={() =>
                            setInstructionMode((mode: InstructionMode) =>
                              mode === InstructionMode.Video
                                ? InstructionMode.Text
                                : InstructionMode.Video
                            )
                          }
                        />
                      </div>
                    </Tooltip>

                    <div className="flex items-start justify-between mt-3 space-x-3">
                      <div>
                        <strong className="m-0 text-base font-semibold leading-none">
                          Visibility
                        </strong>

                        <p className="m-0 mt-1 text-xs text-gray-500">
                          By default everything is visible. By switching to
                          Hidden mode, sensitive details are blurred out. This
                          is intended for demo purposes.
                        </p>
                      </div>

                      <Toggle
                        on={visibilityMode === VisibilityMode.Visible}
                        offLabel="Hide Sensitive Data"
                        onLabel="Show Sensitive Data"
                        offIcon={<EyeOff size={14} />}
                        onIcon={<Eye size={14} />}
                        onChange={() =>
                          setVisibilityMode((mode: VisibilityMode) =>
                            mode === VisibilityMode.Visible
                              ? VisibilityMode.Hidden
                              : VisibilityMode.Visible
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Popover.Panel>
          </Transition>
        </>
      </Popover>
    </>
  )
}

Preferences.displayName = 'Preferences'

export default Preferences
