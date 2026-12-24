import type { BackupFolder } from '../db/BackupFolder'
import ScrollArea from './ScrollArea'
import CategoryButton from './CategoryButton'
import { Images, Folder, StickyNote } from 'lucide-react'
import { useContext, useState } from 'react'
import type { Sqlite3Static } from '@sqlite.org/sqlite-wasm'
import PreferencesContext, {
  VisibilityMode,
} from '../contexts/PreferencesContext'
import type { Library } from '../repositories/Library'
import Button from './Button'
import Modal from './Modal'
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
      <Modal
        isOpen={!!category}
        setIsOpen={() => setCategory(undefined)}
        title={category?.name === 'Photos' ? 'Library' : (category?.name ?? '')}
        icon={category && <category.icon />}
        actions={
          <Button variant="secondary" onClick={() => setCategory(undefined)}>
            Done
          </Button>
        }
      >
        <ScrollArea className="max-h-[60dvh] text-gray-100 text-base break-words [overflow-wrap:anywhere]">
          {hidden ? (
            <p>Switch visibility to Visible to preview and save these items.</p>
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
        </ScrollArea>
      </Modal>
    </>
  )
}
