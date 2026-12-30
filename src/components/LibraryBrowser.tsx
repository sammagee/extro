import type { BackupFolder } from '../db/BackupFolder'
import CategoryButton from './CategoryButton'
import { Images, Folder, StickyNote } from 'lucide-react'
import { useContext, useState } from 'react'
import type { Sqlite3Static } from '@sqlite.org/sqlite-wasm'
import PreferencesContext, {
  VisibilityMode,
} from '../contexts/PreferencesContext'
import type { Library } from '../repositories/Library'
import Modal, { LibraryView } from './Modal'
import MediaBrowser from './MediaBrowser'
import Notes from './Notes'

export type BrowserProps = {
  library: Library
  folder: BackupFolder
  sql: Sqlite3Static
}

export default function LibraryBrowser(props: BrowserProps) {
  const { photos, files, notes } = props.library
  const choices = [
    { name: 'Photos', icon: Images, available: photos.length > 0 },
    { name: 'Files', icon: Folder, available: files.length > 0 },
    { name: 'Notes', icon: StickyNote, available: !!notes },
  ]
  const [category, setCategory] = useState<(typeof choices)[number]>()
  const { visibilityMode } = useContext(PreferencesContext)
  const hidden = visibilityMode === VisibilityMode.Hidden
  return (
    <>
      {choices
        .filter((choice) => choice.available)
        .map((choice) => (
          <CategoryButton
            key={choice.name}
            label={choice.name}
            icon={choice.icon}
            onClick={() => setCategory(choice)}
          />
        ))}
      <Modal isOpen={!!category} setIsOpen={() => setCategory(undefined)}>
        {hidden ? (
          <LibraryView title={category?.name ?? ''}>
            Switch to Visible to browse and save items.
          </LibraryView>
        ) : category?.name === 'Notes' ? (
          <Notes {...props} />
        ) : (
          category && (
            <MediaBrowser
              folder={props.folder}
              entries={category.name === 'Photos' ? photos : files}
              photos={category.name === 'Photos'}
            />
          )
        )}
      </Modal>
    </>
  )
}
