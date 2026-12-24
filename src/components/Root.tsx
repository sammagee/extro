import {
  nativeFolder,
  selectedFolder,
  type BackupFolder,
} from '../db/BackupFolder'
import { hasNativePicker } from '../utils/support'
import { List } from 'lucide-react'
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

const Root = () => {
  const [sql, setSql] = useState<Sqlite3Static | null>(null)
  const [backupFolder, setBackupFolder] = useState<BackupFolder | null>(null)
  const [library, setLibrary] = useState<Library>()
  const [contacts, setContacts] = useState<ContactEntries | null>(null)
  const [loadingBackup, setLoadingBackup] = useState<boolean>(false)
  const [step, setStep] = useState<Step>(Step.Backup)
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

  const view = async (files?: FileList) => {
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
        source instanceof FileList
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
      setLibrary(nextLibrary)
      setBackupFolder(folder)
      setContacts(nextContacts)
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setStep(Step.Open)
        window.alert(
          'Could not read the backup index. Choose an unencrypted iPhone backup folder.'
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
    initSQLite().then((instance) => setSql(instance))
  }, [])

  return (
    <BackupContext.Provider value={{ sql, backupFolder }}>
      <ContactsContext.Provider value={contacts}>
        <div className="mt-6 prose prose-xl text-gray-200">
          <p className="font-semibold">
            Follow the steps below to access your data:
          </p>

          <Info type="note">
            These steps use Finder on a Mac. If you already have an unencrypted
            backup, you can open its folder directly in step 3. On iPhone or
            iPad, make the folder available in Files first (iOS or iPadOS 18.4
            or later).
            <button
              className="block mt-2 underline"
              disabled={loadingBackup}
              onClick={open}
            >
              Go to Open Backup Folder
            </button>
          </Info>

          <ol>
            <li>
              <Details
                summary="Back up your iPhone"
                open={step === Step.Backup}
              >
                <p className="!mt-2 text-base">
                  Plug your iPhone into your Mac, then open Finder. You should
                  see your iPhone&apos;s name show up in Finder&apos;s sidebar.
                  Click that name. Then click the &quot;Back Up&quot; button and
                  wait for it to finish.
                </p>

                <Button ref={backupBtn} className="w-full" onClick={locate}>
                  I&apos;m backed up
                </Button>
              </Details>
            </li>
            <li>
              <Details
                summary="Locate your backup folder"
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
                  You should now see a list of folders with names like <br />
                  <code>00000000-0000000000000000</code>. Locate the folder that
                  was most recently modified. Move or copy this folder to be
                  another folder that is more easily accessible (e.g. your{' '}
                  <code>Downloads</code> folder).
                </p>

                <Info>
                  You will be able to find the most recent backup by changing
                  your Finder display mode to&nbsp;&nbsp;
                  <List className="relative inline-block w-3 h-3 -mt-0.5 text-gray-400" />
                  . It will be the most recently modified folder.
                </Info>

                <Button ref={locateBtn} className="w-full mt-6" onClick={open}>
                  Found It
                </Button>
              </Details>
            </li>
            <li>
              <Details
                summary="Open your backup folder"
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

                  <span className="flex-1 mx-4 text-center">
                    Open Backup Folder
                  </span>

                  {loadingBackup && <LoadingIndicator color="text-brand-100" />}
                </Button>
              </Details>
            </li>
            <li>
              <Details
                summary="Choose what you would like to export"
                disabled={
                  [Step.Backup, Step.Locate, Step.Open].includes(step) ||
                  !contacts
                }
                open={step === Step.View}
              >
                {contacts && library && backupFolder && sql && (
                  <div ref={choices}>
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
                      Only items listed in this backup appear here.
                      iCloud-synced content may be missing.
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
