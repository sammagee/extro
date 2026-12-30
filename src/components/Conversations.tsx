import ContactPhotos from './ContactPhotos'
import ScrollArea from './ScrollArea'
import CategoryButton from './CategoryButton'
import { MessageCircleMore, Download, ArrowDown } from 'lucide-react'
import MessageRepository from '../repositories/MessageRepository'
import { useMemo } from 'react'
import useBackupList from '../hooks/useBackupList'
import clsx from 'clsx'
import React, { forwardRef, useContext, useEffect, useState } from 'react'
import PreferencesContext, {
  IPreferencesContext,
  VisibilityMode,
} from '../contexts/PreferencesContext'
import Contact from '../models/Contact'
import Conversation from '../models/Conversation'
import ConversationRepository from '../repositories/ConversationRepository'
import { downloadHtml } from '../utils/html'
import Avatar from './Avatar'
import LoadingIndicator from './icons/LoadingIndicator'
import Messages from './Messages'
import Modal, { Header } from './Modal'

const Conversations = forwardRef<HTMLButtonElement>(({}, ref) => {
  const { visibilityMode } = useContext<IPreferencesContext>(PreferencesContext)
  const [selectedConversation, setSelectedConversation] = useState<
    Conversation | undefined
  >()
  const {
    isOpen,
    setIsOpen,
    open,
    load,
    items: conversations,
    end,
    loadingPage,
    loading,
    error,
    container,
    loader,
    database,
    contacts,
  } = useBackupList('SMS', ConversationRepository, !selectedConversation)
  const repository = useMemo(() => {
    if (selectedConversation && database.current && contacts)
      return new MessageRepository(
        database.current,
        contacts,
        selectedConversation.id
      )
  }, [selectedConversation, contacts, database])

  function downloadMessages() {
    if (selectedConversation && repository)
      downloadHtml(
        selectedConversation.displayName,
        repository,
        visibilityMode === VisibilityMode.Hidden
      )
  }

  const resetMessages = () => {
    setSelectedConversation(undefined)
  }

  const selectConversation = async (conversation: Conversation) => {
    setSelectedConversation(conversation)
  }

  return (
    <>
      <CategoryButton
        ref={ref}
        label="Conversations"
        icon={MessageCircleMore}
        loading={loading}
        onClick={open}
      />

      {error && <p role="alert">{error}</p>}
      <Modal
        isOpen={isOpen}
        setIsOpen={() => {
          setIsOpen(false)
          resetMessages()
        }}
      >
        <ContactPhotos>
          <Header
            title={
              selectedConversation
                ? visibilityMode === VisibilityMode.Hidden
                  ? 'Messages'
                  : selectedConversation.displayName
                : 'Conversations'
            }
            back={selectedConversation && resetMessages}
            actions={
              selectedConversation && (
                <button
                  className="nav-action"
                  aria-label="Download messages"
                  onClick={downloadMessages}
                >
                  <Download />
                </button>
              )
            }
          />
          {!conversations.length && <p>No conversations found.</p>}
          {!selectedConversation && (
            <div className="w-full">
              <ScrollArea
                id="conversationsContainer"
                ref={container}
                className="max-h-[67dvh]"
              >
                {conversations?.map((conversation) => (
                  <button
                    className="list-row before:left-17 relative flex items-center justify-between w-full px-2 py-2 gap-3 overflow-hidden text-left transition-colors ease-in-out duration-250 focus:outline-none hover:bg-gray-800 focus:bg-gray-800 group"
                    key={conversation.id}
                    onClick={() => selectConversation(conversation)}
                  >
                    <Participants contacts={conversation.contacts} />
                    <div
                      className={clsx(
                        'min-w-0 flex-1',
                        visibilityMode === VisibilityMode.Hidden && 'blur-sm'
                      )}
                    >
                      <span className="font-semibold line-clamp-1">
                        {conversation.displayName}
                      </span>
                      <p className="text-sm break-all line-clamp-1">
                        {conversation.text}
                      </p>
                    </div>
                  </button>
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
                      <ArrowDown className="w-4 h-4 text-gray-500" />
                    ) : (
                      <LoadingIndicator size="w-4 h-4" />
                    )}
                  </button>
                ) : (
                  <p className="sr-only">End of Conversations</p>
                )}
              </ScrollArea>
            </div>
          )}

          {repository && (
            <div className="w-full">
              <Messages repository={repository} />
            </div>
          )}
        </ContactPhotos>
      </Modal>
    </>
  )
})

Conversations.displayName = 'Conversations'

export default Conversations

function Participants({ contacts }: { contacts: (Contact | string)[] }) {
  if (contacts.length === 1) return <Avatar contact={contacts[0]} />
  const positions =
    contacts.length === 2
      ? ['top-1 left-1 size-6', 'bottom-1 right-1 size-6']
      : [
          'top-1 left-1 size-6',
          'right-0.5 top-4 size-5',
          'left-3 bottom-1 size-4',
        ]
  return (
    <div className="static shrink-0 group/participants">
      <div className="size-12 rounded-full bg-white/10">
        {contacts.slice(0, 3).map((contact, i) => (
          <Avatar
            key={i}
            contact={contact}
            size={positions[i]}
            className="absolute ring-1 ring-black [&>span]:text-[9px]"
            disableTooltip
          />
        ))}
      </div>
      <div className="absolute top-2 left-2 z-10 max-w-[calc(100%-1rem)] flex items-center overflow-x-auto bg-gray-800 invisible group-hover/participants:visible">
        {contacts.map((contact, i) => (
          <Avatar
            key={i}
            contact={contact}
            className="-ml-2 first:ml-0"
            border="border-4 border-gray-800"
          />
        ))}
      </div>
    </div>
  )
}
