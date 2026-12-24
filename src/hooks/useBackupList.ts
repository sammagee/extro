import { useContext, useEffect, useRef, useState } from 'react'
import type { Database } from 'sql.js'
import Data from '../config/data'
import BackupContext from '../contexts/BackupContext'
import ContactsContext from '../contexts/ContactsContext'
import DatabaseFactory from '../db/DatabaseFactory'
import type { ContactEntries } from '../repositories/ContactRepository'

export default function useBackupList<T>(
  location: 'SMS' | 'Voicemails',
  Repository: new (
    db: Database,
    contacts: ContactEntries
  ) => { getAll(page: number): Promise<T[]> },
  showList = true
) {
  const { sql, backupFolder } = useContext(BackupContext)
  const contacts = useContext(ContactsContext)
  const [isOpen, setIsOpen] = useState(false)
  const [loadingPage, setLoadingPage] = useState(false)
  const [error, setError] = useState('')
  const [items, setItems] = useState<T[]>([])
  const [end, setEnd] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const loader = useRef<HTMLButtonElement>(null)
  const database = useRef<Database | null>(null)
  const mounted = useRef(true)
  const busy = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      database.current?.close()
    }
  }, [])

  async function load() {
    if (!sql || !backupFolder || !contacts || busy.current || end) return
    busy.current = true
    setLoadingPage(true)
    setError('')
    try {
      const db =
        database.current ??
        (await DatabaseFactory.create(sql, backupFolder, location))
      if (!mounted.current) {
        db.close()
        return
      }
      database.current = db
      const page = await new Repository(db, contacts).getAll(
        items.length / Data.limit
      )
      setItems([...items, ...page])
      setEnd(page.length < Data.limit)
      setIsOpen(true)
    } catch {
      setError('Couldn’t read ' + location + ' from this backup.')
    } finally {
      busy.current = false
      setLoadingPage(false)
    }
  }

  useEffect(() => {
    if (!isOpen || !showList || loadingPage || error || !loader.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) load()
      },
      { root: container.current, rootMargin: '128px' }
    )
    observer.observe(loader.current)
    return () => observer.disconnect()
  }, [isOpen, showList, loadingPage, error, items])

  function open() {
    if (items.length || end) setIsOpen(true)
    else load()
  }

  return {
    isOpen,
    setIsOpen,
    open,
    load,
    items,
    end,
    loadingPage,
    loading: loadingPage && !isOpen,
    error,
    container,
    loader,
    database,
    contacts,
    backupFolder,
  }
}
