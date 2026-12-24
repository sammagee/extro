import {
  Voicemail,
  Trash2,
  CircleStop,
  CirclePlay,
  Download,
  ArrowDown,
} from 'lucide-react'
import useBackupList from '../hooks/useBackupList'
import BenzAMRRecorder from 'benz-amr-recorder'
import clsx from 'clsx'
import dayjs from 'dayjs'
import uniqueId from 'lodash/uniqueId'
import React, { forwardRef, useContext, useEffect, useState } from 'react'
import PreferencesContext, {
  IPreferencesContext,
  VisibilityMode,
} from '../contexts/PreferencesContext'
import Contact from '../models/Contact'
import VoicemailRepository from '../repositories/VoicemailRepository'
import { filehash } from '../utils/file'
import Avatar from './Avatar'
import Button from './Button'
import LoadingIndicator from './icons/LoadingIndicator'
import Modal from './Modal'
import RadialProgress from './RadialProgress'
import Tooltip from './Tooltip'

let amr: BenzAMRRecorder

const Voicemails = forwardRef<HTMLButtonElement>(({}, ref) => {
  const { visibilityMode } = useContext<IPreferencesContext>(PreferencesContext)
  const {
    isOpen,
    setIsOpen,
    open,
    load,
    items: voicemails,
    end,
    loadingPage,
    loading,
    error,
    container,
    loader,
    backupFolder,
  } = useBackupList('Voicemails', VoicemailRepository)
  const [currentVoicemail, setCurrentVoicemail] = useState<string | undefined>()
  const [currentVoicemailProgress, setCurrentVoicemailProgress] = useState<
    number | undefined
  >()
  const getFile = async (id: string) => {
    const location = filehash(`Library/Voicemail/${id}.amr`)
    const dirHandle = await backupFolder?.getDirectoryHandle(
      location.slice(0, 2)
    )
    const fileHandle = await dirHandle?.getFileHandle(location)

    return await fileHandle?.getFile()
  }

  const play = async (id: string) => {
    if (amr) amr.stop()

    const file = await getFile(id)

    amr = new BenzAMRRecorder()

    if (file) {
      setCurrentVoicemail(id)

      await amr.initWithBlob(file)

      amr.play()
      amr.onEnded(() => setCurrentVoicemail(undefined))
    }
  }

  const stop = () => {
    amr.stop()
  }

  const download = async (id: string, datetime: string, name: string) => {
    const file = await getFile(id)

    if (amr) amr.stop()

    if (file) {
      const link = document.createElement('a')

      link.href = window.URL.createObjectURL(file)
      link.download = `${dayjs(datetime).format('YYYYMMDDHHmmss')}_${name
        .toLowerCase()
        .split(' ')
        .join('_')}.amr`

      document.body.appendChild(link)

      link.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window,
        })
      )

      document.body.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }
  }

  useEffect(() => {
    const interval = setInterval(() => {
      if (!amr?.getDuration() || !amr?.getCurrentPosition()) return

      setCurrentVoicemailProgress(
        (amr.getCurrentPosition() / amr.getDuration()) * 100
      )
    }, 1000)

    return () => {
      clearInterval(interval)
      amr?.stop()
    }
  }, [])

  return (
    <>
      <Button
        ref={ref}
        className="w-full mt-6"
        disabled={loading}
        loading={loading}
        onClick={open}
      >
        <span className="flex-shrink-0 inline-block w-5" />

        <span className="flex-1 mx-4 text-center">Voicemails</span>

        {loading ? (
          <LoadingIndicator color="text-brand-100" />
        ) : (
          <Voicemail className="flex-shrink-0 w-5 h-5 opacity-75" />
        )}
      </Button>

      {error && <p role="alert">{error}</p>}
      <Modal
        actions={
          <Button
            offsetClass="focus:ring-offset-gray-800"
            variant="secondary"
            onClick={() => setIsOpen(false)}
          >
            Close
          </Button>
        }
        icon={<Voicemail />}
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        title="Voicemails"
      >
        {voicemails.length > 0 && (
          <div className="w-full">
            <div
              id="voicemailsContainer"
              ref={container}
              className="mt-3 overflow-y-auto sm:-ml-6 max-h-48 shadow-scroll overscroll-contain"
            >
              {voicemails.map((voicemail) => (
                <div key={uniqueId('voicemail')}>
                  <div className="flex items-center justify-between w-full px-6 py-2 space-x-3 overflow-hidden text-left group">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center flex-shrink-0 -space-x-6">
                        <Avatar contact={voicemail.contact} disableTooltip />
                      </div>

                      <div>
                        <span
                          className={clsx(
                            'block font-semibold',
                            visibilityMode === VisibilityMode.Hidden &&
                              'filter blur-sm'
                          )}
                        >
                          {voicemail.contact instanceof Contact
                            ? voicemail.contact.getFullName()
                            : voicemail.contact}
                        </span>
                        <div className="flex items-center space-x-1 text-gray-500">
                          <Tooltip
                            content={
                              voicemail.getDuration('m') !== '0'
                                ? voicemail.getDuration(
                                    'm [minutes], s [seconds]'
                                  )
                                : voicemail.getDuration('s [seconds]')
                            }
                            placement="right"
                          >
                            <time>{voicemail.getDuration()}</time>
                          </Tooltip>
                          <span>&middot;</span>
                          <Tooltip
                            content={voicemail.datetime}
                            placement="right"
                          >
                            <span>{dayjs(voicemail.datetime).fromNow()}</span>
                          </Tooltip>
                          {voicemail.trashed && (
                            <>
                              <span>&middot;</span>
                              <Tooltip
                                content="This voicemail was deleted"
                                placement="right"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Tooltip>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center flex-shrink-0 space-x-2">
                      {currentVoicemail && currentVoicemail === voicemail.id ? (
                        <button
                          className="flex items-center justify-center w-10 h-10 transition-colors duration-200 ease-in-out bg-gray-800 rounded-full select-none hover:bg-gray-700 focus:bg-gray-700 focus:ring-2 focus:ring-gray-700 focus:outline-none focus:ring-offset-2 focus:ring-offset-gray-800"
                          aria-label="Stop voicemail"
                          onClick={() => stop()}
                        >
                          <RadialProgress
                            className="absolute"
                            color="text-brand-500"
                            radius={24}
                            stroke={2}
                            progress={currentVoicemailProgress || 0}
                          />

                          <CircleStop className="w-5 h-5 text-gray-500" />
                        </button>
                      ) : (
                        <button
                          className="flex items-center justify-center w-10 h-10 transition-colors duration-200 ease-in-out bg-gray-800 rounded-full select-none hover:bg-gray-700 focus:bg-gray-700 focus:ring-2 focus:ring-gray-700 focus:outline-none focus:ring-offset-2 focus:ring-offset-gray-800"
                          aria-label="Play voicemail"
                          onClick={() => play(voicemail.id)}
                        >
                          <CirclePlay className="w-5 h-5 text-gray-500" />
                        </button>
                      )}

                      <button
                        className="flex items-center justify-center w-10 h-10 transition-colors duration-200 ease-in-out bg-gray-800 rounded-full select-none hover:bg-gray-700 focus:bg-gray-700 focus:ring-2 focus:ring-gray-700 focus:outline-none focus:ring-offset-2 focus:ring-offset-gray-800"
                        aria-label="Download voicemail"
                        onClick={() =>
                          download(
                            voicemail.id,
                            voicemail.datetime,
                            voicemail.contact instanceof Contact
                              ? voicemail.contact.getFullName()
                              : voicemail.contact
                          )
                        }
                      >
                        <Download className="w-5 h-5 text-gray-500" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {!end ? (
                <button
                  ref={loader}
                  className={clsx(
                    'select-none flex items-center justify-center w-10 h-10 mx-auto mt-3 transition-colors duration-200 ease-in-out bg-gray-800 rounded-full shadow-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-gray-900 focus:ring-offset-2 focus:bg-gray-700',
                    loadingPage
                      ? 'opacity-50 cursor-not-allowed'
                      : 'hover:bg-gray-700'
                  )}
                  disabled={loadingPage}
                  aria-label="Load more"
                  onClick={load}
                >
                  {!loadingPage ? (
                    <ArrowDown className="w-4 h-4 text-gray-500" />
                  ) : (
                    <LoadingIndicator size="w-4 h-4" />
                  )}
                </button>
              ) : (
                <p className="py-4 mx-auto text-xs text-center text-gray-600">
                  End of Voicemails
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  )
})

Voicemails.displayName = 'Voicemails'

export default Voicemails
