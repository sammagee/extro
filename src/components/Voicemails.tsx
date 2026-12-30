import ContactPhotos from './ContactPhotos'
import ScrollArea from './ScrollArea'
import CategoryButton from './CategoryButton'
import {
  Voicemail,
  Trash2,
  Square,
  Play,
  Download,
  ArrowDown,
} from 'lucide-react'
import useBackupList from '../hooks/useBackupList'
import BenzAMRRecorder from 'benz-amr-recorder'
import clsx from 'clsx'
import dayjs from 'dayjs'
import React, {
  forwardRef,
  useContext,
  useEffect,
  useState,
  useRef,
} from 'react'
import PreferencesContext, {
  IPreferencesContext,
  VisibilityMode,
} from '../contexts/PreferencesContext'
import Contact from '../models/Contact'
import VoicemailRepository from '../repositories/VoicemailRepository'
import { filehash } from '../utils/file'
import Avatar from './Avatar'
import { save } from '../repositories/Library'
import LoadingIndicator from './icons/LoadingIndicator'
import Modal, { Header } from './Modal'
import RadialProgress from './RadialProgress'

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
    return backupFolder?.getFile(location)
  }

  const player = useRef<BenzAMRRecorder | null>(null)
  const [audioError, setAudioError] = useState('')

  function stop() {
    const previous = player.current
    player.current = null
    previous?.stop()
    setCurrentVoicemail(undefined)
    setCurrentVoicemailProgress(0)
  }

  async function play(id: string) {
    stop()
    setAudioError('')
    const audio = new BenzAMRRecorder()
    player.current = audio
    setCurrentVoicemail(id)
    try {
      const file = await getFile(id)
      if (!file) throw new Error()
      if (player.current !== audio) return
      await audio.initWithBlob(file)
      if (player.current !== audio) return
      audio.onEnded(() => {
        if (player.current === audio) {
          player.current = null
          setCurrentVoicemail(undefined)
        }
      })
      audio.play()
    } catch {
      if (player.current !== audio) return
      player.current = null
      setCurrentVoicemail(undefined)
      setAudioError('Couldn’t play this voicemail.')
    }
  }

  async function download(id: string, datetime: string, name: string) {
    setAudioError('')
    try {
      const file = await getFile(id)
      if (!file) throw new Error()
      save(
        file,
        dayjs(datetime).format('YYYYMMDDHHmmss') +
          '_' +
          name.toLowerCase().replaceAll(' ', '_') +
          '.amr'
      )
    } catch {
      setAudioError('Couldn’t save this voicemail.')
    }
  }

  useEffect(() => {
    if (!currentVoicemail) return
    const interval = setInterval(() => {
      const audio = player.current
      if (audio?.getDuration())
        setCurrentVoicemailProgress(
          (100 * audio.getCurrentPosition()) / audio.getDuration()
        )
    }, 500)
    return () => clearInterval(interval)
  }, [currentVoicemail])

  useEffect(
    () => () => {
      const audio = player.current
      player.current = null
      audio?.stop()
    },
    []
  )

  return (
    <>
      <CategoryButton
        ref={ref}
        label="Voicemail"
        icon={Voicemail}
        loading={loading}
        onClick={open}
      />

      {error && <p role="alert">{error}</p>}
      <Modal
        isOpen={isOpen}
        setIsOpen={() => {
          stop()
          setAudioError('')
          setIsOpen(false)
        }}
      >
        <ContactPhotos>
          <Header title="Voicemail" />
          {audioError && <p role="alert">{audioError}</p>}
          {!voicemails.length && <p>No voicemail found.</p>}
          {voicemails.length > 0 && (
            <div className="w-full">
              <ScrollArea
                id="voicemailsContainer"
                ref={container}
                className="max-h-[67dvh]"
              >
                {voicemails.map((voicemail) => (
                  <div
                    key={voicemail.id}
                    className="voice-row flex items-center gap-2 py-2 border-b border-white/10"
                    data-playing={currentVoicemail === voicemail.id}
                  >
                    <Avatar
                      contact={voicemail.contact}
                      disableTooltip
                      size="size-11"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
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
                          <div className="text-xs text-[#98989d] tabular-nums">
                            <time title={voicemail.datetime}>
                              {dayjs(voicemail.datetime).format('M/D/YY')}
                            </time>{' '}
                            · {voicemail.getDuration()}
                          </div>
                        </div>
                        <div className="voice-actions flex shrink-0 text-sky-400">
                          {currentVoicemail &&
                          currentVoicemail === voicemail.id ? (
                            <button
                              className="grid size-11 place-items-center rounded-full hover:bg-white/10 focus-visible:ring-2"
                              aria-label="Stop voicemail"
                              onClick={() => stop()}
                            >
                              <RadialProgress
                                className="absolute"
                                color="text-sky-400"
                                radius={20}
                                stroke={2}
                                progress={currentVoicemailProgress || 0}
                              />

                              <Square className="size-4 fill-current" />
                            </button>
                          ) : (
                            <button
                              className="grid size-11 place-items-center rounded-full hover:bg-white/10 focus-visible:ring-2"
                              aria-label="Play voicemail"
                              onClick={() => play(voicemail.id)}
                            >
                              <Play className="size-4 fill-current" />
                            </button>
                          )}

                          <button
                            className="grid size-11 place-items-center rounded-full hover:bg-white/10 focus-visible:ring-2"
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
                            <Download className="size-4 fill-current" />
                          </button>
                        </div>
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
        </ContactPhotos>
      </Modal>
    </>
  )
})

Voicemails.displayName = 'Voicemails'

export default Voicemails
