import { Images, Folder, StickyNote } from 'lucide-react'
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
  const choices = [
    { name: 'Photos', icon: Images, count: photos.length },
    { name: 'Files', icon: Folder, count: files.length },
    { name: 'Notes', icon: StickyNote, count: notes ? undefined : 0 },
  ]
  const [category, setCategory] = useState<(typeof choices)[number]>()
  const { visibilityMode } = useContext(PreferencesContext)
  const hidden = visibilityMode === VisibilityMode.Hidden
  return (
    <>
      {choices
        .filter((choice) => choice.count !== 0)
        .map((choice) => {
          const Icon = choice.icon
          return (
            <Button
              key={choice.name}
              className="w-full mt-6"
              onClick={() => setCategory(choice)}
            >
              <span className="w-5 shrink-0" />
              <span className="flex-1 mx-4 text-center">
                {choice.name}
                {choice.count !== undefined && (
                  <span className="text-sm ml-2">
                    {choice.count.toLocaleString()}
                  </span>
                )}
              </span>
              <Icon className="shrink-0 w-5 h-5 opacity-75" />
            </Button>
          )
        })}
      <Modal
        isOpen={!!category}
        setIsOpen={() => setCategory(undefined)}
        title={category?.name ?? ''}
        icon={category && <category.icon />}
        actions={
          <Button variant="secondary" onClick={() => setCategory(undefined)}>
            Done
          </Button>
        }
      >
        <div className="max-h-[60dvh] overflow-auto text-gray-100 text-base break-words [overflow-wrap:anywhere]">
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
        </div>
      </Modal>
    </>
  )
}
