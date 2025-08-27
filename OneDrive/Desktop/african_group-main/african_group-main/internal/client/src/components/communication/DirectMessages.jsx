import { useState, useEffect } from 'react'
import Avatar from '../common/Avatar'
import userService from '../../services/userService'
import Button from '../common/Button'

const DirectMessages = ({
  conversations = [],
  selectedId,
  onSelectConversation,
  currentUserId,
  onCreateConversation,
  allUsers = [],
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredConversations, setFilteredConversations] = useState([])
  const [isNewMessageModalOpen, setIsNewMessageModalOpen] = useState(false)
  const [possibleRecipients, setPossibleRecipients] = useState([])
  const [selectedRecipients, setSelectedRecipients] = useState([])
  const [searchUserTerm, setSearchUserTerm] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [availableUsers, setAvailableUsers] = useState(allUsers || [])
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [groupName, setGroupName] = useState('')

  const [error, setError] = useState(null)

  useEffect(() => {
    console.log('Received conversations:', conversations)
    if (conversations && conversations.length > 0) {
      console.log('First conversation structure:', conversations[0])
      console.log(
        'Communications in first conversation:',
        conversations[0].Communications
      )
    }
  }, [conversations])

  useEffect(() => {
    if (!conversations) return
    setFilteredConversations(
      conversations.filter((conversation) => {
        if (!conversation || !conversation.Users) return false
        const participantMatch = conversation.Users.some(
          (p) =>
            p.id !== currentUserId &&
            (p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.fullName?.toLowerCase().includes(searchTerm.toLowerCase()))
        )
        const messageMatch = conversation.lastMessage?.content
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase())
        return participantMatch || messageMatch
      })
    )
  }, [conversations, searchTerm, currentUserId])

  useEffect(() => {
    if (isNewMessageModalOpen && searchUserTerm.length >= 2) fetchUsers()
    else if (isNewMessageModalOpen && availableUsers.length > 0)
      filterAndSetPossibleRecipients(availableUsers)
  }, [searchUserTerm, isNewMessageModalOpen])

  useEffect(() => {
    if (isNewMessageModalOpen && availableUsers.length > 0)
      filterAndSetPossibleRecipients(availableUsers)
  }, [searchUserTerm, selectedRecipients, availableUsers])

  useEffect(() => {
    if (conversations) {
      console.log('Current conversation:', conversations)
      console.log('Users:', conversations.Users)
    }
  }, [conversations])

  const fetchUsers = async () => {
    setIsLoadingUsers(true)
    setError(null)
    try {
      const response =
        searchUserTerm.length >= 2
          ? await userService.searchUsers(searchUserTerm)
          : await userService.getAllUsers()
      const users = Array.isArray(response) ? response : response.data || []
      if (Array.isArray(users))
        setAvailableUsers(users.filter((u) => u.id !== currentUserId))
      else {
        console.error('Invalid user data format:', users)
        setError('Failed to load users')
      }
    } catch (err) {
      console.error('Error fetching users:', err)
      setError('Failed to load users. Please try again.')
    } finally {
      setIsLoadingUsers(false)
    }
  }

  const filterAndSetPossibleRecipients = (users) => {
    const filtered = users
      .filter(
        (user) =>
          user.id !== currentUserId &&
          !selectedRecipients.some((r) => r.id === user.id) &&
          ((user.fullName &&
            user.fullName
              .toLowerCase()
              .includes(searchUserTerm.toLowerCase())) ||
            (user.name &&
              user.name.toLowerCase().includes(searchUserTerm.toLowerCase())) ||
            (user.email &&
              user.email
                .toLowerCase()
                .includes(searchUserTerm.toLowerCase())) ||
            (user.username &&
              user.username
                .toLowerCase()
                .includes(searchUserTerm.toLowerCase())))
      )
      .sort((a, b) => {
        const nameA = a.fullName || a.name || a.username || a.email || ''
        const nameB = b.fullName || b.name || b.username || b.email || ''
        return nameA.localeCompare(nameB)
      })
    setPossibleRecipients(filtered)
  }

  const getRecipientInfo = (conversation) => {
    if (!conversation || !conversation.Users)
      return { name: 'Unknown User', avatar: null }

    const users = conversation.Users || []

    if (conversation.type === 'group' && conversation.title) {
      return {
        name: conversation.title,
        avatar: null,
        count: users.filter((p) => p.id !== currentUserId).length,
      }
    }

    const recipients = users.filter((p) => p.id !== currentUserId)
    if (recipients.length === 0) return { name: 'Unknown User', avatar: null }

    if (recipients.length === 1) {
      const recipient = recipients[0]
      return {
        ...recipient,
        name: recipient.fullName || recipient.name || 'Unknown User',
        avatar: recipient.avatar,
      }
    }

    return {
      name: `${recipients[0].fullName || recipients[0].name || 'User'} + ${
        recipients.length - 1
      } others`,
      avatar: recipients[0].avatar,
      count: recipients.length,
    }
  }

  const getLastMessagePreview = (conversation) => {
    if (!conversation) return 'No messages yet'
    const lastMessage =
      conversation.lastMessage ||
      (conversation.Communications && conversation.Communications.length > 0
        ? conversation.Communications[conversation.Communications.length - 1]
        : null)
    if (!lastMessage) return 'No messages yet'
    const isSender = lastMessage.senderId === currentUserId
    const participants = conversation.Users || conversation.Users || []
    const senderName = isSender
      ? 'You'
      : (participants &&
          participants.find((p) => p.id === lastMessage.senderId)?.fullName) ||
        participants.find((p) => p.id === lastMessage.senderId)?.name ||
        'Unknown'
    const preview =
      lastMessage.content?.length > 25
        ? lastMessage.content.substring(0, 25) + '...'
        : lastMessage.content || ''
    return `${senderName}: ${preview}`
  }

  const getReadReceiptStatus = (conversation) => {
    if (
      !conversation ||
      !conversation.lastMessage ||
      conversation.lastMessage.senderId !== currentUserId
    )
      return null
    const readStatus = conversation.lastMessage.readStatus || 'sent'
    const style = {
      width: '14px',
      height: '14px',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
    }
    switch (readStatus) {
      case 'delivered':
        return (
          <svg
            style={{ ...style, color: 'var(--text-muted)' }}
            viewBox="0 0 24 24"
          >
            <path d="M5 12l5 5L20 7" />
            <path d="M12 12l5 5" />
          </svg>
        )
      case 'read':
        return (
          <svg
            style={{ ...style, color: 'var(--status-success-text)' }}
            viewBox="0 0 24 24"
          >
            <path d="M5 12l5 5L20 7" />
            <path d="M12 12l5 5" />
          </svg>
        )
      case 'sent':
      default:
        return (
          <svg
            style={{ ...style, color: 'var(--text-muted)' }}
            viewBox="0 0 24 24"
          >
            <path d="M5 12l5 5L20 7" />
          </svg>
        )
    }
  }

  const formatMessageDate = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const today = new Date()
    if (date.toDateString() === today.toDateString())
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    if (today.getTime() - date.getTime() < 7 * 24 * 60 * 60 * 1000)
      return date.toLocaleDateString([], { weekday: 'short' })
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }

  const handleSearchUserChange = (e) => setSearchUserTerm(e.target.value)

  const selectRecipient = (user) => {
    setSelectedRecipients([...selectedRecipients, user])
    setSearchUserTerm('')
  }

  const removeRecipient = (user) => {
    setSelectedRecipients(selectedRecipients.filter((r) => r.id !== user.id))
  }

  // Within handleCreateConversation function in DirectMessages.jsx
  const handleCreateConversation = async () => {
    if (selectedRecipients.length === 0) return
    try {
      setIsLoading(true)
      if (onCreateConversation) {
        const messageText = "Hello! I'd like to start a conversation."
        const title =
          selectedRecipients.length > 1
            ? groupName ||
              `Group with ${selectedRecipients
                .map((r) => r.fullName || r.name)
                .join(', ')}`
            : undefined

        await onCreateConversation(
          selectedRecipients.map((r) => r.id),
          messageText,
          title
        )
      }
      setSelectedRecipients([])
      setGroupName('')
      setIsNewMessageModalOpen(false)
    } catch (error) {
      console.error('Failed to create conversation:', error)
      setError('Failed to create conversation. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const resetModal = () => {
    setIsNewMessageModalOpen(false)
    setSelectedRecipients([])
    setSearchUserTerm('')
    setError(null)
  }

  return (
    <div className="flex flex-col h-full bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <div className="p-4 border-b border-[var(--border-light)] bg-[var(--bg-secondary)] flex items-center justify-between">
        <div className="flex items-center w-full">
          <div className="relative flex-1">
            <svg
              style={{
                width: '16px',
                height: '16px',
                stroke: 'var(--text-muted)',
                strokeWidth: 2,
                fill: 'none',
                position: 'absolute',
                left: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
              }}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full p-2 !pl-8 md:p-3 !md:pl-10 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)] text-sm md:text-base"
              placeholder="Search conversations..."
            />
          </div>
        </div>
        <button
          onClick={() => setIsNewMessageModalOpen(true)}
          className="ml-2 md:ml-4 p-2 md:px-4 md:py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] flex items-center gap-2"
        >
          <svg
            style={{
              width: '16px',
              height: '16px',
              stroke: 'currentColor',
              strokeWidth: 2,
              fill: 'none',
            }}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4v16m8-8H4"
            />
          </svg>
          <span className="hidden md:inline">New Message</span>
        </button>
        {selectedRecipients.length > 1 && (
          <div className="mt-4">
            <label className="block mb-2 font-medium text-sm md:text-base">
              Group Name:
            </label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Enter group name"
              className="w-full p-2 md:p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)] text-sm md:text-base"
            />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredConversations.length > 0 ? (
          filteredConversations.map((conversation) => {
            const recipient = getRecipientInfo(conversation)
            const isSelected = selectedId === conversation.id
            const hasUnread = conversation.unreadCount > 0

            return (
              <div
                key={conversation.id}
                className={`p-4 border-b border-[var(--border-light)] cursor-pointer hover:bg-[var(--table-row-hover)] ${
                  isSelected ? 'bg-[var(--status-success-bg)]' : ''
                } ${hasUnread ? 'font-bold' : ''}`}
                onClick={() => onSelectConversation(conversation.id)}
              >
                <div className="flex items-center">
                  {recipient.count > 1 ? (
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-lg">
                        {(recipient.fullName || recipient.name || '?').charAt(
                          0
                        )}
                      </div>
                      <span className="absolute bottom-0 right-0 text-xs bg-[var(--bg-accent)] text-[var(--text-on-accent)] rounded-full w-5 h-5 flex items-center justify-center">
                        {recipient.count}
                      </span>
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-lg overflow-hidden">
                      {recipient.avatar ? (
                        <img
                          src={recipient.avatar}
                          alt={recipient.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        (recipient.fullName || recipient.name || '?').charAt(0)
                      )}
                    </div>
                  )}
                  <div className="flex-1 min-w-0 ml-3">
                    <div className="flex justify-between items-center">
                      <p
                        className={`font-medium text-sm md:text-base ${
                          hasUnread ? '' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {recipient.name || 'Unknown User'}
                      </p>
                      {conversation.unreadCount > 0 && (
                        <span className="ml-2 bg-[var(--bg-accent)] text-[var(--text-on-accent)] text-xs rounded-full px-2 py-1">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <p
                        className={`text-xs md:text-sm truncate ${
                          hasUnread ? '' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {getLastMessagePreview(conversation)}
                      </p>
                      <div className="flex items-center ml-2">
                        {getReadReceiptStatus(conversation)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end ml-2">
                    {conversation.lastMessage && (
                      <div className="text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {formatMessageDate(
                          conversation.lastMessage.createdAt ||
                            conversation.lastMessage.timestamp
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-[var(--text-muted)]">
            <svg
              style={{
                width: '40px',
                height: '40px',
                stroke: 'currentColor',
                strokeWidth: 2,
                fill: 'none',
              }}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <p className="mt-2">
              {searchTerm
                ? 'No conversations match your search'
                : 'No conversations yet'}
            </p>
            <p>
              {searchTerm
                ? 'Try different keywords'
                : 'Start a new conversation with the "New" button'}
            </p>
          </div>
        )}
      </div>

      {isNewMessageModalOpen && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] w-full max-w-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">New Message</h3>
                <button
                  onClick={resetModal}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-2"
                >
                  <svg
                    style={{
                      width: '18px',
                      height: '18px',
                      stroke: 'currentColor',
                      strokeWidth: 2,
                      fill: 'none',
                    }}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div className="space-y-4">
                {error && (
                  <div className="p-3 rounded-[var(--radius-lg)] bg-[var(--status-error-bg)] text-[var(--status-error-text)] border border-[var(--status-error-border)] text-sm">
                    {error}
                  </div>
                )}
                <div>
                  <label className="block mb-2 font-medium text-sm md:text-base">
                    To:
                  </label>
                  <div className="flex flex-wrap items-center border border-[var(--border-light)] rounded-[var(--radius-lg)] p-2 min-h-10 focus-within:ring-2 focus-within:ring-[var(--bg-accent)]">
                    {selectedRecipients.map((user) => (
                      <div
                        key={user.id}
                        className="bg-[var(--bg-accent)] text-[var(--text-on-accent)] rounded-full px-2 md:px-3 py-1 text-xs md:text-sm flex items-center mr-2 mb-1"
                      >
                        <span>
                          {user.fullName ||
                            user.name ||
                            user.username ||
                            user.email ||
                            'User'}
                        </span>
                        <button
                          onClick={() => removeRecipient(user)}
                          className="ml-2 hover:text-[var(--text-muted)] p-1"
                        >
                          <svg
                            style={{
                              width: '14px',
                              height: '14px',
                              stroke: 'currentColor',
                              strokeWidth: 2,
                              fill: 'none',
                            }}
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                    <input
                      type="text"
                      value={searchUserTerm}
                      onChange={handleSearchUserChange}
                      className="flex-1 outline-none min-w-20 bg-[var(--bg-primary)] text-[var(--text-primary)] text-sm md:text-base"
                      placeholder={
                        selectedRecipients.length > 0
                          ? ''
                          : 'Search for users...'
                      }
                    />
                  </div>
                </div>
                {(searchUserTerm.length >= 2 || isLoadingUsers) && (
                  <div className="border border-[var(--border-light)] rounded-[var(--radius-lg)] max-h-40 overflow-y-auto bg-[var(--bg-secondary)] shadow-[var(--shadow-md)]">
                    {isLoadingUsers ? (
                      <div className="p-3 text-center text-[var(--text-muted)]">
                        <div className="flex items-center justify-center">
                          <svg
                            style={{
                              width: '20px',
                              height: '20px',
                              stroke: 'currentColor',
                              strokeWidth: 2,
                              fill: 'none',
                            }}
                            viewBox="0 0 24 24"
                            className="animate-spin"
                          >
                            <circle
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                              className="opacity-25"
                            />
                            <path
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              className="opacity-75"
                            />
                          </svg>
                          <span className="ml-2">Loading users...</span>
                        </div>
                      </div>
                    ) : possibleRecipients.length > 0 ? (
                      possibleRecipients.map((user) => (
                        <div
                          key={user.id}
                          className="p-2 md:p-3 hover:bg-[var(--table-row-hover)] cursor-pointer flex items-center"
                          onClick={() => selectRecipient(user)}
                        >
                          <div className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-sm">
                            {(
                              user.fullName ||
                              user.name ||
                              user.username ||
                              '?'
                            ).charAt(0)}
                          </div>
                          <span className="ml-2 text-sm md:text-base">
                            {user.fullName ||
                              user.name ||
                              user.username ||
                              user.email ||
                              'Unknown User'}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="p-3 text-center text-[var(--text-muted)] text-sm">
                        No users found
                      </div>
                    )}
                  </div>
                )}
                <div className="flex justify-end space-x-3 mt-4">
                  <button
                    onClick={resetModal}
                    className="px-3 md:px-4 py-1 md:py-2 rounded-[var(--radius-lg)] border border-[var(--border-light)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] text-sm md:text-base"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateConversation}
                    disabled={selectedRecipients.length === 0 || isLoading}
                    className="px-3 md:px-4 py-1 md:py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] disabled:bg-[var(--border-light)] disabled:text-[var(--text-muted)] text-sm md:text-base"
                  >
                    {isLoading ? (
                      <span className="flex items-center">
                        <svg
                          style={{
                            width: '16px',
                            height: '16px',
                            stroke: 'currentColor',
                            strokeWidth: 2,
                            fill: 'none',
                          }}
                          viewBox="0 0 24 24"
                          className="animate-spin mr-2"
                        >
                          <circle
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                            className="opacity-25"
                          />
                          <path
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            className="opacity-75"
                          />
                        </svg>
                        Creating...
                      </span>
                    ) : selectedRecipients.length > 1 ? (
                      'Create Group'
                    ) : (
                      'Start Conversation'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DirectMessages
