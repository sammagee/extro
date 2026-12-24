import { useContext, useState } from 'react'
import type { SqlJsStatic } from 'sql.js'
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
  folder: FileSystemDirectoryHandle
  sql: SqlJsStatic
}

export default function LibraryBrowser(props: BrowserProps) {
  const { photos, files, notes } = props.library
  const [category, setCategory] = useState('')
  const { visibilityMode } = useContext(PreferencesContext)
  const hidden = visibilityMode === VisibilityMode.Hidden
  const choices = {
    Photos: photos.length,
    Files: files.length,
    Notes: notes ? 1 : 0,
  }
  return (
    <>
      {Object.entries(choices)
        .filter(([, count]) => count)
        .map(([name, count]) => (
          <Button
            key={name}
            className="w-full mt-6 gap-3"
            onClick={() => setCategory(name)}
          >
            {name}{' '}
            {name !== 'Notes' && (
              <span className="text-sm">{count.toLocaleString()}</span>
            )}
          </Button>
        ))}
      <Modal
        isOpen={!!category}
        setIsOpen={() => setCategory('')}
        title={category}
        actions={
          <Button variant="secondary" onClick={() => setCategory('')}>
            Done
          </Button>
        }
      >
        <div className="max-h-[60dvh] overflow-auto text-gray-100 text-base break-words [overflow-wrap:anywhere]">
          {hidden ? (
            <p>Switch visibility to Visible to preview and save these items.</p>
          ) : category === 'Notes' ? (
            <Notes {...props} />
          ) : (
            category && (
              <MediaBrowser
                folder={props.folder}
                entries={category === 'Photos' ? photos : files}
                photos={category === 'Photos'}
              />
            )
          )}
        </div>
      </Modal>
    </>
  )
}
