import { lazy, Suspense, useState } from 'react'
import type { SqlJsStatic } from 'sql.js'
import BackupContext from '../contexts/BackupContext'
import ContactsContext from '../contexts/ContactsContext'
import DatabaseFactory from '../db/DatabaseFactory'
import ContactRepository, {
  ContactEntries,
} from '../repositories/ContactRepository'
import { isSupported } from '../utils/support'
import BackupPreview from './BackupPreview'

const Conversations = lazy(() => import('./Conversations'))
const Voicemails = lazy(() => import('./Voicemails'))

interface Backup {
  sql: SqlJsStatic
  backupFolder: FileSystemDirectoryHandle
  contacts: ContactEntries
}

const Root = () => {
  const [backup, setBackup] = useState<Backup | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function openBackup() {
    setLoading(true)
    setError('')
    try {
      const backupFolder = await window.showDirectoryPicker()
      const { default: SQL } = await import('../db/SQL')
      const sql = await SQL.getInstance()
      const db = await DatabaseFactory.create(sql, backupFolder, 'AddressBook')
      try {
        const contacts = await new ContactRepository(db).getAll()
        setBackup({ sql, backupFolder, contacts })
      } finally {
        db.close()
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setError(
          'Couldn’t read this folder. Choose the numbered folder of an unencrypted iPhone backup and allow access.'
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main>
      <div className="grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <section className="mx-auto max-w-xl">
          <h1 className="text-[clamp(2.75rem,5.6vw,4.6rem)] leading-[1.06] font-semibold tracking-[-0.055em] text-balance">
            Revisit your <span className="text-brand-300">iPhone backup.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-gray-400">
            Read old conversations, replay voicemails, and save the ones you
            want to keep.
          </p>
          {backup ? (
            <BackupContext.Provider value={backup}>
              <ContactsContext.Provider value={backup.contacts}>
                <p
                  role="status"
                  className="mt-6 truncate text-sm text-brand-300"
                >
                  Opened {backup.backupFolder.name}
                </p>
                <div className="grid sm:grid-cols-2 sm:gap-3">
                  <Suspense fallback={<p role="status">Loading viewer…</p>}>
                    <Conversations />
                    <Voicemails />
                  </Suspense>
                </div>
                <button
                  className="mt-5 text-sm underline underline-offset-4"
                  onClick={() => setBackup(null)}
                >
                  Close backup
                </button>
              </ContactsContext.Provider>
            </BackupContext.Provider>
          ) : isSupported() ? (
            <>
              <button
                className="mt-8 inline-flex items-center gap-3 rounded-xl bg-brand-300 px-6 py-4 font-semibold text-gray-950 transition hover:bg-brand-200 disabled:opacity-60"
                disabled={loading}
                onClick={openBackup}
              >
                <svg
                  className="size-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 19V5a1 1 0 0 1 1-1h5l3 3h7a1 1 0 0 1 1 1v3M3 19l3-8h16l-3 9H4a1 1 0 0 1-1-1Z" />
                </svg>
                {loading ? 'Opening…' : 'Open backup folder'}
              </button>
              {error && (
                <p role="alert" className="mt-4 max-w-md text-sm text-rose-300">
                  {error}
                </p>
              )}
            </>
          ) : (
            <p className="mt-7 max-w-sm text-brand-200">
              To open a backup, visit extro.app in{' '}
              <a className="underline" href="https://www.google.com/chrome/">
                Chrome
              </a>{' '}
              or{' '}
              <a className="underline" href="https://www.microsoft.com/edge">
                Edge
              </a>{' '}
              on your computer.
            </p>
          )}
          <p className="mt-5 flex items-center gap-2 text-sm text-gray-400">
            <svg
              className="size-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <rect x="5" y="10" width="14" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 1 1 8 0v3" />
            </svg>
            Your backup stays on your device.
          </p>
        </section>
        <BackupPreview />
      </div>

      <section id="guide" className="border-y border-white/10 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">
          How it works on Mac
        </h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          <li>
            <h3 className="font-medium">
              <span className="mr-3 font-mono text-brand-300">01</span>Back up
              your iPhone
            </h3>
            <p className="mt-3 leading-relaxed text-gray-400">
              Connect your iPhone to your Mac. In Finder, select your iPhone and
              back it up to this Mac. Extro reads unencrypted backups only.
            </p>
          </li>
          <li>
            <h3 className="font-medium">
              <span className="mr-3 font-mono text-brand-300">02</span>Find the
              folder
            </h3>
            <p className="mt-3 leading-relaxed text-gray-400">
              In Finder, press ⇧⌘G and paste the path below. Copy the most
              recently modified backup folder to Downloads.
            </p>
            <code className="mt-3 block text-xs text-brand-200 [overflow-wrap:anywhere]">
              ~/Library/Application Support/MobileSync/Backup
            </code>
          </li>
          <li>
            <h3 className="font-medium">
              <span className="mr-3 font-mono text-brand-300">03</span>Browse
              and save
            </h3>
            <p className="mt-3 leading-relaxed text-gray-400">
              Choose Open backup folder above and select the copy. Save a
              conversation as an HTML file or download a voicemail as an AMR
              audio file.
            </p>
          </li>
        </ol>
      </section>
    </main>
  )
}

export default Root
