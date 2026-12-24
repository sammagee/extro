import ScrollArea from './ScrollArea'
import CategoryButton from './CategoryButton'
import { MessageCircleMore, ArrowLeft, ArrowDown } from 'lucide-react'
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
import Button from './Button'
import LoadingIndicator from './icons/LoadingIndicator'
import Messages from './Messages'
import Modal from './Modal'
import Tooltip from './Tooltip'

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
        actions={
          <>
            {selectedConversation && (
              <Button
                variant="secondary"
                className="max-sm:px-4"
                offsetClass="ml-3 focus:ring-offset-gray-800"
                onClick={downloadMessages}
              >
                Download<span className="hidden sm:inline">&nbsp;Messages</span>
              </Button>
            )}
            <Button
              offsetClass="focus:ring-offset-gray-800"
              variant="tertiary"
              onClick={() => setIsOpen(false)}
            >
              Close
            </Button>
          </>
        }
        icon={<MessageCircleMore />}
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        title="Conversations"
      >
        <h3 className="text-sm font-semibold text-gray-500">
          {selectedConversation ? (
            <div className="flex items-center space-x-2">
              <button
                className="focus:outline-none focus:ring-2 focus:ring-brand-500"
                aria-label="Back to conversations"
                onClick={resetMessages}
              >
                <ArrowLeft className="w-4 h-4 text-gray-500" />
              </button>

              <span className="line-clamp-1">
                Conversation with{' '}
                <Tooltip
                  content={selectedConversation?.displayName}
                  placement="bottom"
                >
                  <span
                    className={clsx(
                      'text-gray-400',
                      visibilityMode === VisibilityMode.Hidden && 'blur-sm'
                    )}
                  >
                    {selectedConversation?.displayName}
                  </span>
                </Tooltip>
              </span>
            </div>
          ) : (
            'Choose a Conversation'
          )}
        </h3>

        {!selectedConversation && (
          <div className="w-full">
            <ScrollArea
              id="conversationsContainer"
              ref={container}
              className="mt-3 max-h-48 sm:-ml-6"
            >
              {conversations?.map((conversation) => (
                <button
                  className="relative flex items-center justify-between w-full px-2 sm:px-6 py-2 gap-3 overflow-hidden text-left transition-colors ease-in-out duration-250 rounded-xl focus:outline-none hover:bg-gray-800 focus:bg-gray-800 group"
                  key={conversation.id}
                  onClick={() => selectConversation(conversation)}
                >
                  <div
                    className={clsx(
                      'min-w-0',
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

                  <div className="static flex items-center flex-shrink-0 group/participants">
                    {conversation.contacts
                      .slice(0, 3)
                      .map((contact: Contact | string, index) => (
                        <Avatar
                          contact={contact}
                          className="-ml-2 first:ml-0 transition-colors ease-in-out duration-250"
                          border="border-4 border-gray-900 group-hover:border-gray-800 group-focus:border-gray-800"
                          tooltipPlacement="left"
                          key={index}
                        />
                      ))
                      .reverse()}

                    {conversation.contacts.length > 3 && (
                      <div className="absolute right-2 sm:right-6 max-w-[calc(100%-1rem)] sm:max-w-[calc(100%-3rem)] flex flex-row-reverse items-center overflow-x-auto bg-gray-800 invisible group-hover/participants:visible">
                        {conversation.contacts.map(
                          (contact: Contact | string, index) => (
                            <Avatar
                              contact={contact}
                              className="-mr-2 first:mr-0"
                              border="border-4 border-gray-800"
                              tooltipPlacement="left"
                              key={index}
                            />
                          )
                        )}
                      </div>
                    )}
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
                <p className="py-4 mx-auto text-xs text-center text-gray-600">
                  End of Conversations
                </p>
              )}
            </ScrollArea>
          </div>
        )}

        {repository && (
          <div className="w-full">
            <Messages repository={repository} />
          </div>
        )}
      </Modal>
    </>
  )
})

Conversations.displayName = 'Conversations'

export default Conversations
