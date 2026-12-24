import ScrollArea from './ScrollArea'
import CategoryButton from './CategoryButton'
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
      <CategoryButton
        ref={ref}
        label="Voicemails"
        icon={Voicemail}
        loading={loading}
        onClick={open}
      />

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
        title="Voicemail"
      >
        {voicemails.length > 0 && (
          <div className="w-full">
            <ScrollArea
              id="voicemailsContainer"
              ref={container}
              className="mt-3 max-h-[56dvh]"
            >
              {voicemails.map((voicemail) => (
                <div key={voicemail.id} className="flex gap-3 pt-3">
                  <Avatar
                    contact={voicemail.contact}
                    disableTooltip
                    size="size-11"
                  />
                  <div className="min-w-0 flex-1 border-b border-white/15 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-white font-semibold">
                          {voicemail.unread && (
                            <span
                              role="img"
                              aria-label="Unread"
                              className="size-2.5 shrink-0 rounded-full bg-[#0a84ff]"
                            />
                          )}
                          <span
                            className={clsx(
                              'truncate',
                              visibilityMode === VisibilityMode.Hidden &&
                                'blur-sm'
                            )}
                          >
                            {voicemail.contact instanceof Contact
                              ? voicemail.contact.getFullName()
                              : voicemail.contact}
                          </span>
                          {voicemail.trashed && (
                            <Trash2 aria-label="Deleted" size={14} />
                          )}
                        </div>
                        {voicemail.transcript && (
                          <p
                            className={clsx(
                              'line-clamp-2 text-sm text-[#98989d]',
                              visibilityMode === VisibilityMode.Hidden &&
                                'blur-sm'
                            )}
                          >
                            “{voicemail.transcript}”
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-right text-sm">
                        <time title={voicemail.datetime} className="text-white">
                          {dayjs(voicemail.datetime).format('M/D/YY')}
                        </time>
                        <div className="tabular-nums text-[#98989d]">
                          {voicemail.getDuration()}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-1">
                      {currentVoicemail && currentVoicemail === voicemail.id ? (
                        <button
                          className="flex items-center justify-center w-10 h-10 transition-colors duration-200 ease-in-out bg-gray-800 rounded-full select-none hover:bg-gray-700 focus:bg-gray-700 focus:ring-2 focus:ring-gray-700 focus:outline-none focus:ring-offset-2 focus:ring-offset-gray-800"
                          aria-label="Stop voicemail"
                          onClick={() => stop()}
                        >
                          <RadialProgress
                            className="absolute"
                            color="text-sky-400"
                            radius={24}
                            stroke={2}
                            progress={currentVoicemailProgress || 0}
                          />

                          <CircleStop className="w-5 h-5 text-gray-200" />
                        </button>
                      ) : (
                        <button
                          className="flex items-center justify-center w-10 h-10 transition-colors duration-200 ease-in-out bg-gray-800 rounded-full select-none hover:bg-gray-700 focus:bg-gray-700 focus:ring-2 focus:ring-gray-700 focus:outline-none focus:ring-offset-2 focus:ring-offset-gray-800"
                          aria-label="Play voicemail"
                          onClick={() => play(voicemail.id)}
                        >
                          <CirclePlay className="w-5 h-5 text-gray-200" />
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
                        <Download className="w-5 h-5 text-gray-200" />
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
                    <ArrowDown className="w-4 h-4 text-gray-200" />
                  ) : (
                    <LoadingIndicator size="w-4 h-4" />
                  )}
                </button>
              ) : (
                <p className="sr-only">End of Voicemails</p>
              )}
            </ScrollArea>
          </div>
        )}
      </Modal>
    </>
  )
})

Voicemails.displayName = 'Voicemails'

export default Voicemails
