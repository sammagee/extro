import {
  demoFolder,
  nativeFolder,
  selectedFolder,
  type BackupFolder,
} from '../db/BackupFolder'
import { hasNativePicker } from '../utils/support'
import React, { useEffect, useRef, useState } from 'react'
import { Sqlite3Static } from '@sqlite.org/sqlite-wasm'
import BackupContext from '../contexts/BackupContext'
import ContactsContext from '../contexts/ContactsContext'
import DatabaseFactory from '../db/DatabaseFactory'
import { inventory, type Library } from '../repositories/Library'
import LibraryBrowser from './LibraryBrowser'
import initSQLite from '../db/SQL'
import ContactRepository, {
  ContactEntries,
} from '../repositories/ContactRepository'
import { scrollTo } from '../utils/scroll'
import Button from './Button'
import Conversations from './Conversations'
import Details from './Details'
import LoadingIndicator from './icons/LoadingIndicator'
import Info from './Info'
import Voicemails from './Voicemails'

enum Step {
  Backup,
  Locate,
  Open,
  View,
}

const demo = new URLSearchParams(window.location.search).has('demo')

const Root = () => {
  const [sql, setSql] = useState<Sqlite3Static | null>(null)
  const [backupFolder, setBackupFolder] = useState<BackupFolder | null>(null)
  const [library, setLibrary] = useState<Library>()
  const [contacts, setContacts] = useState<ContactEntries | null>(null)
  const [loadingBackup, setLoadingBackup] = useState<boolean>(false)
  const [step, setStep] = useState<Step>(demo ? Step.Open : Step.Backup)
  const [sample, setSample] = useState(false)
  const backupBtn = useRef<HTMLButtonElement>(null)
  const locateBtn = useRef<HTMLButtonElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)
  const openBtn = useRef<HTMLButtonElement>(null)
  const choices = useRef<HTMLDivElement>(null)
  const voicemailsBtn = useRef<HTMLButtonElement>(null)

  const locate = () => {
    setStep(Step.Locate)
    setTimeout(() => {
      if (!locateBtn.current) return
      scrollTo(locateBtn.current)
      locateBtn.current.focus()
    }, 100)
  }

  const open = () => {
    setStep(Step.Open)
    setTimeout(() => {
      if (!openBtn.current) return
      scrollTo(openBtn.current)
      openBtn.current.focus()
    }, 100)
  }

  const view = async (files?: FileList | 'demo') => {
    if (!sql || loadingBackup) return
    if (!files && !hasNativePicker()) {
      folderInput.current?.click()
      return
    }
    try {
      const source = files ?? (await window.showDirectoryPicker())
      // Unmount the previous lists and close their databases before switching.
      setContacts(null)
      setLoadingBackup(true)
      setBackupFolder(null)
      setLibrary(undefined)
      const folder =
        source === 'demo'
          ? await demoFolder()
          : source instanceof FileList
            ? await selectedFolder(source)
            : nativeFolder(source)
      const nextLibrary = await inventory(sql, folder)
      let nextContacts: ContactEntries = {}
      try {
        const db = await DatabaseFactory.create(sql, folder, 'AddressBook')
        try {
          nextContacts = await new ContactRepository(db).getAll()
        } finally {
          db.close()
        }
      } catch {
        // Contacts only provide display names for calls and messages.
      }
      setSample(source === 'demo')
      setLibrary(nextLibrary)
      setBackupFolder(folder)
      setContacts(nextContacts)
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setStep(Step.Open)
        window.alert(
          files === 'demo'
            ? 'Could not open the sample backup. Reload to try again.'
            : 'Could not read the backup index. Choose an unencrypted iPhone backup folder.'
        )
      }
      return
    } finally {
      setLoadingBackup(false)
    }
    setStep(Step.View)
    setTimeout(() => {
      const first = choices.current?.querySelector('button')
      if (first) {
        scrollTo(first)
        first.focus()
      } else choices.current?.scrollIntoView()
    }, 100)
  }

  useEffect(() => backupBtn.current?.focus(), [backupBtn])

  useEffect(() => {
    let active = true
    initSQLite().then((instance) => {
      if (active) setSql(instance)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (sql && demo) void view('demo')
  }, [sql])

  return (
    <BackupContext.Provider value={{ sql, backupFolder }}>
      <ContactsContext.Provider value={contacts}>
        <div className="mt-6 prose prose-xl text-gray-200">
          <Info type="note">
            Already have an unencrypted backup? On iPhone or iPad, save its
            folder in Files first (iOS or iPadOS 18.4+).
            <button
              className="block mt-2 underline"
              disabled={loadingBackup}
              onClick={open}
            >
              Skip to step 3
            </button>
          </Info>

          <ol>
            <li>
              <Details
                summary="Back up your iPhone"
                open={step === Step.Backup}
              >
                <p className="!mt-2 text-base">
                  Connect your iPhone to your Mac. In Finder, select your
                  iPhone, choose an unencrypted local backup, then click{' '}
                  <strong>Back Up Now</strong>.
                </p>

                <Button ref={backupBtn} className="w-full" onClick={locate}>
                  Continue
                </Button>
              </Details>
            </li>
            <li>
              <Details
                summary="Find the backup"
                disabled={[Step.Backup].includes(step)}
                open={step === Step.Locate}
              >
                <p className="!mt-2 text-base">
                  Open Finder and press <code>⌘+shift+g</code> on your keyboard.
                  In the box that opens, type{' '}
                  <code>~/Library/Application Support/MobileSync/Backup</code>,
                  then press <code>enter</code>.
                </p>

                <p className="text-base">
                  Sort by Date Modified. Copy the latest numbered folder to
                  Downloads.
                </p>

                <Button ref={locateBtn} className="w-full mt-6" onClick={open}>
                  Continue
                </Button>
              </Details>
            </li>
            <li>
              <Details
                summary="Open the folder"
                disabled={[Step.Backup, Step.Locate].includes(step)}
                open={step === Step.Open}
              >
                <p className="!mt-2 text-base">
                  Select the folder containing <code>Manifest.db</code> (e.g.{' '}
                  <code>Downloads/00000000-0000000000000000</code>).
                </p>

                {!hasNativePicker() && (
                  <Info type="note">
                    Your browser may ask to upload the folder. Extro reads the
                    files locally on this device. Large folders can take a
                    moment to open.
                  </Info>
                )}

                <input
                  hidden
                  ref={folderInput}
                  type="file"
                  webkitdirectory=""
                  multiple
                  onChange={(event) => {
                    const files = event.currentTarget.files
                    if (files?.length) void view(files)
                  }}
                  onClick={(event) => {
                    event.currentTarget.value = ''
                  }}
                />

                <Button
                  ref={openBtn}
                  className="w-full mt-6"
                  disabled={!sql || loadingBackup}
                  loading={loadingBackup}
                  onClick={() => view()}
                >
                  {loadingBackup && (
                    <span className="flex-shrink-0 inline-block w-5" />
                  )}

                  <span className="flex-1 mx-4 text-center">Choose folder</span>

                  {loadingBackup && <LoadingIndicator color="text-brand-100" />}
                </Button>
              </Details>
            </li>
            <li>
              <Details
                summary="Browse & save"
                disabled={!backupFolder}
                open={step === Step.View}
              >
                {contacts && library && backupFolder && sql && (
                  <div ref={choices}>
                    {sample && (
                      <p className="text-sm text-gray-400">
                        Sample backup · Voice by ElevenLabs
                      </p>
                    )}
                    <div className="mt-5 overflow-hidden rounded-xl bg-gray-800 divide-y divide-gray-700 empty:hidden">
                      {library.messages && <Conversations />}
                      {library.voicemail && <Voicemails ref={voicemailsBtn} />}
                      <LibraryBrowser
                        library={library}
                        folder={backupFolder}
                        sql={sql}
                      />
                    </div>
                    <p className="text-sm text-gray-400">
                      {!library.messages &&
                        !library.voicemail &&
                        !library.photos.length &&
                        !library.files.length &&
                        !library.notes &&
                        'No supported items found. '}
                      iCloud items may be missing.
                    </p>
                  </div>
                )}
              </Details>
            </li>
          </ol>
        </div>
      </ContactsContext.Provider>
    </BackupContext.Provider>
  )
}

Root.displayName = 'Root'

export default Root
