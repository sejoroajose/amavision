import { useState, useEffect, useRef } from 'react'
import React from 'react'
import Avatar from '../common/Avatar'
import Button from '../common/Button'
import { MessageCircle, Clock, Check, CheckCheck } from 'lucide-react'
import communicationService from '../../services/communicationService'
import useAuth from '../../hooks/useAuth'

const ChatWindow = ({
  conversation,
  currentUserId,
  onSendMessage,
  onBackToList,
  onDelete
}) => {
  const { user } = useAuth()
  const [newMessage, setNewMessage] = useState('')
  const [showGroupInfo, setShowGroupInfo] = useState(false)
  const [showAddParticipant, setShowAddParticipant] = useState(false)
  const [availableUsers, setAvailableUsers] = useState([])
  const [searchUserTerm, setSearchUserTerm] = useState('')
  const messagesEndRef = useRef(null)
  const lastReadMessageIdRef = useRef(null)
  const isScrolledToBottomRef = useRef(true)
  const messageContainerRef = useRef(null)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [newTitle, setNewTitle] = useState('')

  const isAdmin =
    conversation?.adminId === currentUserId ||
    user?.role === 'admin' ||
    user?.role === 'superadmin'

  useEffect(() => {
    if (
      conversation &&
      conversation.messages &&
      conversation.messages.length > 0
    ) {
      const lastMessage =
        conversation.messages[conversation.messages.length - 1]
      if (lastMessage.senderId !== currentUserId)
        markMessagesAsRead(lastMessage.id)
    }
  }, [conversation?.id, conversation?.messages])

  useEffect(() => {
    scrollToBottom()
  }, [conversation?.messages])

  useEffect(() => {
    if (conversation) {
      console.log('Current conversation:', conversation)
      console.log('Users:', conversation.Users)
    }
  }, [conversation])

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await communicationService.getConversations()
        const allUsers = response
          .flatMap((conv) => conv.Users || [])
          .filter(
            (u) =>
              u.id !== currentUserId &&
              !conversation.Users.some((p) => p.id === u.id)
          )
        setAvailableUsers(allUsers)
      } catch (error) {
        console.error('Failed to fetch users for adding participants:', error)
      }
    }
    if (showAddParticipant) fetchUsers()
  }, [showAddParticipant, conversation, currentUserId])

  const markMessagesAsRead = async (messageId) => {
    try {
      if (lastReadMessageIdRef.current === messageId) return
      lastReadMessageIdRef.current = messageId
      await communicationService.markMessagesAsRead(conversation.id, messageId)
    } catch (error) {
      console.error('Failed to mark messages as read:', error)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSendMessage = (e) => {
    e.preventDefault()
    if (!newMessage.trim()) return
    onSendMessage(newMessage)
    setNewMessage('')
  }

  const handleScroll = () => {
    if (messageContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } =
        messageContainerRef.current
      isScrolledToBottomRef.current =
        Math.abs(scrollHeight - scrollTop - clientHeight) < 10
    }
  }

  const getMessageReadStatus = (message) => {
    if (message.senderId !== currentUserId) return null
    if (!message.deliveredAt) return 'sent'
    if (!message.readAt) return 'delivered'
    return 'read'
  }

  const renderReadReceipt = (status) => {
    const style = {
      width: '14px',
      height: '14px',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
    }
    if (status === 'sent')
      return (
        <svg
          style={{ ...style, color: 'var(--text-muted)' }}
          viewBox="0 0 24 24"
        >
          <path d="M5 12l5 5L20 7" />
        </svg>
      )
    if (status === 'delivered' || status === 'read')
      return (
        <svg
          style={{
            ...style,
            color:
              status === 'read'
                ? 'var(--status-success-text)'
                : 'var(--text-muted)',
          }}
          viewBox="0 0 24 24"
        >
          <path d="M5 12l5 5L20 7" />
          <path d="M12 12l5 5" />
        </svg>
      )
    return null
  }

  const handleUpdateTitle = async () => {
    try {
      await communicationService.updateConversationTitle(
        conversation.id,
        newTitle
      )
      conversation.title = newTitle
      setIsEditingTitle(false)
    } catch (error) {
      console.error('Failed to update title:', error)
    }
  }

  const handleRemoveParticipant = async (userId) => {
    try {
      await communicationService.removeParticipantFromConversation(
        conversation.id,
        userId
      )
      conversation.Users = conversation.Users.filter((p) => p.id !== userId)
      setShowGroupInfo(false)
    } catch (error) {
      console.error('Failed to remove participant:', error)
    }
  }

  const handleAddParticipants = async (newParticipantIds) => {
    try {
      await communicationService.addParticipantsToConversation(
        conversation.id,
        newParticipantIds
      )
      const newParticipants = availableUsers.filter((u) =>
        newParticipantIds.includes(u.id)
      )
      conversation.Users = [...conversation.Users, ...newParticipants]
      setShowAddParticipant(false)
    } catch (error) {
      console.error('Failed to add participants:', error)
    }
  }

  if (!conversation) {
    return (
      <div className="flex flex-col h-full bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <svg
              style={{
                width: '40px',
                height: '40px',
                stroke: 'var(--text-muted)',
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
            <p className="mt-2 text-[var(--text-muted)]">
              Select a conversation to start messaging
            </p>
          </div>
        </div>
      </div>
    )
  }

  const recipients =
    conversation.Users?.filter((p) => p.id !== currentUserId) || []
  const recipientNames = recipients
    .map((r) => r.fullName || r.name || 'Unknown User')
    .join(', ')
  const filteredUsers = availableUsers.filter(
    (u) =>
      !conversation.Users.some((p) => p.id === u.id) &&
      (u.fullName || u.name || '')
        .toLowerCase()
        .includes(searchUserTerm.toLowerCase())
  )

  return (
    <div className="flex flex-col h-full bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <div className="p-4 border-b border-[var(--border-light)] bg-[var(--bg-secondary)] flex items-center justify-between">
        <div className="flex items-center">
          <button
            onClick={onBackToList}
            className="mr-2 p-2 hover:bg-[#054c44] text-[var(--text-muted)] rounded-full flex items-center justify-center"
          >
            <svg
              style={{
                width: '20px',
                height: '20px',
                stroke: 'currentColor',
                strokeWidth: 2,
                fill: 'none',
              }}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
          {conversation.type === 'group' ? (
            <div className="w-10 h-10 rounded-full bg-[#128C7E] flex items-center justify-center text-lg mr-3">
              <svg
                style={{
                  width: '24px',
                  height: '24px',
                  stroke: 'white',
                  strokeWidth: 2,
                  fill: 'none',
                }}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
          ) : (
            <div className="flex mr-3">
              {recipients.slice(0, 1).map((recipient) => (
                <div
                  key={recipient.id}
                  className="w-10 h-10 rounded-full bg-[#128C7E] flex items-center justify-center text-lg"
                >
                  {recipient?.avatar ? (
                    <img
                      src={recipient?.avatar}
                      alt={recipient?.fullName || recipient?.name || '?'}
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    (recipient?.fullName || recipient?.name || '?').charAt(0)
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex-1">
            <h3 className="font-medium text-left text-base md:text-lg">
              {conversation.type === 'group'
                ? conversation.title || 'Group Conversation'
                : recipientNames || 'Unknown User'}
            </h3>
            <div className="text-xs md:text-sm text-left text-gray-200">
              <span>
                {recipients.length} participant
                {recipients.length !== 1 ? 's' : ''}
              </span>
              {recipients.length === 1 && recipients[0]?.isOnline && (
                <span className="ml-2 flex items-center">
                  <span className="w-2 h-2 rounded-full bg-[#25D366] mr-1"></span>
                  Online
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center">
          {conversation.type === 'group' && (
            <button
              onClick={() => setShowGroupInfo(true)}
              className="p-2 text-white hover:bg-[#054c44] rounded-full"
            >
              <svg
                style={{
                  width: '20px',
                  height: '20px',
                  stroke: 'currentColor',
                  strokeWidth: 2,
                  fill: 'none',
                }}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </button>
          )}
          {isAdmin && conversation?.type === 'group' && (
            <button
              onClick={() => onDelete(conversation.id)}
              className="p-2 text-white hover:bg-[#054c44] rounded-full ml-1"
              title="Delete group"
            >
              <svg
                style={{
                  width: '20px',
                  height: '20px',
                  stroke: 'currentColor',
                  strokeWidth: 2,
                  fill: 'none',
                }}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div
        ref={messageContainerRef}
        className="flex-1 overflow-y-auto p-4  bg-opacity-30"
        onScroll={handleScroll}
        /* style={{
          backgroundImage:
            "url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAApgAAAKYB3X3/OAAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAANCSURBVEiJtZZPbBtFFMZ/M7ubXdtdb1xSFyeilBapySVU8h8OoFaooFSqiihIVIpQBKci6KEg9Q6H9kovIHoCIVQJJCKE1ENFjnAgcaSGC6rEnxBwA04Tx43t2FnvDAfjkNibxgHxnWb2e/u992bee7tCa00YFsffekFY+nUzFtjW0LrvjRXrCDIAaPLlW0nHL0SsZtVoaF98mLrx3pdhOqLtYPHChahZcYYO7KvPFxvRl5XPp1sN3adWiD1ZAqD6XYK1b/dvE5IWryTt2udLFedwc1+9kLp+vbbpoDh+6TklxBeAi9TL0taeWpdmZzQDry0AcO+jQ12RyohqqoYoo8RDwJrU+qXkjWtfi8Xxt58BdQuwQs9qC/afLwCw8tnQbqYAPsgxE1S6F3EAIXux2oQFKm0ihMsOF71dHYx+f3NND68ghCu1YIoePPQN1pGRABkJ6Bus96CutRZMydTl+TvuiRW1m3n0eDl0vRPcEysqdXn+jsQPsrHMquGeXEaY4Yk4wxWcY5V/9scqOMOVUFthatyTy8QyqwZ+kDURKoMWxNKr2EeqVKcTNOajqKoBgOE28U4tdQl5p5bwCw7BWquaZSzAPlwjlithJtp3pTImSqQRrb2Z8PHGigD4RZuNX6JYj6wj7O4TFLbCO/Mn/m8R+h6rYSUb3ekokRY6f/YukArN979jcW+V/S8g0eT/N3VN3kTqWbQ428m9/8k0P/1aIhF36PccEl6EhOcAUCrXKZXXWS3XKd2vc/TRBG9O5ELC17MmWubD2nKhUKZa26Ba2+D3P+4/MNCFwg59oWVeYhkzgN/JDR8deKBoD7Y+ljEjGZ0sosXVTvbc6RHirr2reNy1OXd6pJsQ+gqjk8VWFYmHrwBzW/n+uMPFiRwHB2I7ih8ciHFxIkd/3Omk5tCDV1t+2nNu5sxxpDFNx+huNhVT3/zMDz8usXC3ddaHBj1GHj/As08fwTS7Kt1HBTmyN29vdwAw+/wbwLVOJ3uAD1wi/dUH7Qei66PfyuRj4Ik9is+hglfbkbfR3cnZm7chlUWLdwmprtCohX4HUtlOcQjLYCu+fzGJH2QRKvP3UNz8bWk1qMxjGTOMThZ3kvgLI5AzFfo379UAAAAASUVORK5CYII=')",
        }} */
      >
        {conversation.messages?.length > 0 ? (
          <div className="flex flex-col gap-1">
            {conversation.messages?.map((message, index) => {
              const isMyMessage = message.senderId === currentUserId
              const sender = conversation.Users.find(
                (p) => p.id === message.senderId
              )
              const showAvatar =
                !isMyMessage &&
                (index === 0 ||
                  conversation.messages[index - 1].senderId !==
                    message.senderId)
              const status = getMessageReadStatus(message)
              const nextIsSameSender =
                index < conversation.messages.length - 1 &&
                conversation.messages[index + 1].senderId === message.senderId
              const prevIsSameSender =
                index > 0 &&
                conversation.messages[index - 1].senderId === message.senderId
              const date = new Date(message.timestamp || message.createdAt)
              const showDate =
                index === 0 ||
                new Date(
                  conversation.messages[index - 1].timestamp ||
                    conversation.messages[index - 1].createdAt
                ).toDateString() !== date.toDateString()

              return (
                <React.Fragment key={message.id}>
                  {showDate && (
                    <div className="flex justify-center my-3">
                      <div className="px-4 py-1 bg-[#E1F3FB] text-xs text-gray-700 rounded-lg shadow-sm">
                        {date.toLocaleDateString([], {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </div>
                    </div>
                  )}
                  <div
                    className={`flex ${
                      isMyMessage ? 'justify-end' : 'justify-start'
                    } ${
                      nextIsSameSender && prevIsSameSender ? 'my-0.5' : 'my-1.5'
                    }`}
                  >
                    {!isMyMessage && showAvatar ? (
                      <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-sm mr-2 mt-1">
                        {sender?.avatar ? (
                          <img
                            src={sender?.avatar}
                            alt={sender?.fullName || sender?.name || '?'}
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          (sender?.fullName || sender?.name || '?').charAt(0)
                        )}
                      </div>
                    ) : !isMyMessage ? (
                      <div style={{ width: '2rem', marginRight: '0.5rem' }} />
                    ) : null}
                    <div
                      className={`relative max-w-[70%] md:max-w-[60%] p-2 px-3 rounded-lg shadow-sm ${
                        isMyMessage
                          ? 'bg-[#DCF8C6] text-black'
                          : 'bg-white text-black'
                      }`}
                      style={{
                        borderTopLeftRadius:
                          !isMyMessage && !prevIsSameSender ? '4px' : '8px',
                        borderTopRightRadius:
                          isMyMessage && !prevIsSameSender ? '4px' : '8px',
                        borderBottomLeftRadius:
                          !isMyMessage && !nextIsSameSender ? '4px' : '8px',
                        borderBottomRightRadius:
                          isMyMessage && !nextIsSameSender ? '4px' : '8px',
                      }}
                    >
                      {!isMyMessage && conversation.type === 'group' && (
                        <p
                          className="text-xs font-medium mb-1"
                          style={{ color: 'var(--status-info-text)' }}
                        >
                          {sender?.fullName || sender?.name || 'Unknown'}
                        </p>
                      )}
                      <p className="text-sm md:text-base !text-black break-words">
                        {message.content}
                      </p>
                      <div className="flex justify-end items-center mt-0.5 text-xs text-gray-500">
                        <span className="flex items-center">
                          {date.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {status && (
                          <span className="ml-1">
                            {renderReadReceipt(status)}
                          </span>
                        )}
                      </div>
                      {isMyMessage && !nextIsSameSender && (
                        <div
                          className="absolute bottom-0 right-0 w-2 h-2 bg-[#DCF8C6] transform translate-x-1.5 -translate-y-1"
                          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
                        ></div>
                      )}
                      {!isMyMessage && !nextIsSameSender && (
                        <div
                          className="absolute bottom-0 left-0 w-2 h-2 bg-white transform -translate-x-1.5 -translate-y-1"
                          style={{
                            clipPath: 'polygon(0 0, 100% 0, 100% 100%)',
                          }}
                        ></div>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              )
            })}
            <div ref={messagesEndRef} />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <svg
              style={{
                width: '50px',
                height: '50px',
                stroke: 'currentColor',
                strokeWidth: 1.5,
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
            <p className="mt-2 text-center">No messages yet</p>
            <p className="text-sm">Start the conversation!</p>
          </div>
        )}
      </div>

      <div className="p-2 md:p-4 border-t border-[var(--border-light)] bg-[var(--bg-secondary)] fixed bottom-0 left-0 right-0 md:static">
        <div className="flex items-center gap-2 max-w-2xl mx-auto">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 p-2 md:p-3 border border-[var(--border-light)] rounded-full bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)] text-sm md:text-base"
            autoComplete="off"
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(e)}
          />
          <button
            type="button"
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
            className="p-2 md:p-3 rounded-full bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] disabled:bg-[var(--border-light)] disabled:text-[var(--text-muted)]"
          >
            <svg
              style={{ width: '20px', height: '20px', fill: 'currentColor' }}
              viewBox="0 0 24 24"
            >
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
            </svg>
          </button>
        </div>
      </div>

      {showGroupInfo && (
        <div className="fixed inset-0 overflow-y-auto z-50 text-left bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] w-full max-w-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium text-[var(--status-success-text)]">
                  Group Info
                </h3>
                <button
                  onClick={() => setShowGroupInfo(false)}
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
                <div>
                  <label className="block mb-2 font-bold text-sm">
                    Group Name
                  </label>
                  {isEditingTitle ? (
                    <div className="flex items-center">
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        className="flex-1 p-2 border border-[var(--border-light)] rounded-md bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)] text-sm md:text-base"
                        autoFocus
                      />
                      <button
                        onClick={handleUpdateTitle}
                        className="ml-2 p-2 text-[var(--status-success-text)]"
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
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </button>
                      <button
                        onClick={() => setIsEditingTitle(false)}
                        className="ml-1 p-2 text-[var(--status-error-text)]"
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
                  ) : (
                    <div className="flex items-center text-left justify-between">
                      <h1 className="text-base !font-bold">
                        {conversation.title || 'Unnamed Group'}
                      </h1>
                      <button
                        onClick={() => {
                          setNewTitle(conversation.title || '')
                          setIsEditingTitle(true)
                        }}
                        className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
                            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                          />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>

                <h4 className="!text-sm text-base text-[var(--status-success-text)]">
                  Participants
                </h4>
                <ul className="space-y-3">
                  {conversation?.Users?.map((user) => (
                    <li
                      key={user.id}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-sm mr-2">
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt={user.fullName || user.name}
                              className="w-8 h-8 rounded-full"
                            />
                          ) : (
                            (user.fullName || user.name || '?').charAt(0)
                          )}
                        </div>
                        <span className="text-sm md:text-base">
                          {user.fullName || user.name || 'Unknown'}
                        </span>
                      </div>
                      {user.id !== currentUserId && (
                        <button
                          onClick={() => handleRemoveParticipant(user.id)}
                          className="text-[var(--status-error-text)] hover:underline text-sm"
                        >
                          Remove
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => setShowAddParticipant(true)}
                  className="w-full px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] text-sm md:text-base"
                >
                  Add Participant
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAddParticipant && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] w-full max-w-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">Add Participants</h3>
                <button
                  onClick={() => setShowAddParticipant(false)}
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
                <input
                  type="text"
                  value={searchUserTerm}
                  onChange={(e) => setSearchUserTerm(e.target.value)}
                  placeholder="Search users..."
                  className="w-full p-2 md:p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)] text-sm md:text-base"
                />
                <ul className="max-h-40 overflow-y-auto space-y-2">
                  {filteredUsers.map((user) => (
                    <li
                      key={user.id}
                      className="flex items-center justify-between p-2 hover:bg-[var(--table-row-hover)] cursor-pointer"
                      onClick={() => handleAddParticipants([user.id])}
                    >
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-sm mr-2">
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt={user.fullName || user.name}
                              className="w-8 h-8 rounded-full"
                            />
                          ) : (
                            (user.fullName || user.name || '?').charAt(0)
                          )}
                        </div>
                        <span className="text-sm md:text-base">
                          {user.fullName || user.name || 'Unknown'}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ChatWindow
