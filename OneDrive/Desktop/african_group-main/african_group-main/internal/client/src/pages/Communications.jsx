import React, { useState, useEffect, useRef } from 'react'
import ChatWindow from '../components/communication/ChatWindow'
import GeneralAnnouncements from '../components/communication/GeneralAnnouncements'
import DirectMessages from '../components/communication/DirectMessages'
import communicationService from '../services/communicationService'
import userService from '../services/userService.js'
import useAuth from '../hooks/useAuth'
import '../App.css'
import { useToast } from '../components/common/Toast'

const Communications = () => {
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('messages')
  const [showComposeModal, setShowComposeModal] = useState(false)
  const [conversations, setConversations] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [users, setUsers] = useState([])
  const [selectedConversation, setSelectedConversation] = useState(null)
  const [selectedConversationMessages, setSelectedConversationMessages] =
    useState([])
  const [newMessageContent, setNewMessageContent] = useState('')
  const [recipients, setRecipients] = useState([])
  const [groupName, setGroupName] = useState('')
  const [error, setError] = useState(null)
  const pollingIntervalRef = useRef(null)
  const [pollingInterval, setPollingInterval] = useState(5000)
  const [showSidebar, setShowSidebar] = useState(true)
  const [showParticipantsModal, setShowParticipantsModal] = useState(false)
  const toast = useToast()
  const lastUnreadCountsRef = useRef({})

  useEffect(() => {
    const fetchCommunicationData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await userService.getUsers()

        const usersData = response.data || response
        if (Array.isArray(usersData)) {
          setUsers(usersData.filter((u) => u.id !== user.id))
        } else {
          console.error('Users data is not an array:', usersData)
          setUsers([])
          setError('Received invalid user data format. Please try again.')
        }
        console.log('About to fetch conversations')
        const conversationsData = await communicationService.getConversations()
        console.log('Raw conversations data received:', conversationsData)

        if (Array.isArray(conversationsData) && conversationsData.length > 0) {
          console.log('Setting conversations state with data')
          setConversations(conversationsData)
        } else {
          console.error(
            'Empty or invalid conversations data:',
            conversationsData
          )
        }
        
        await refreshConversations()
        try {
          const announcementsData =
            await communicationService.getAnnouncements()
          setAnnouncements(
            Array.isArray(announcementsData) ? announcementsData : []
          )
        } catch (error) {
          console.error('Failed to fetch announcements:', error)
          setAnnouncements([])
          if (!error)
            setError('Could not load announcements. Please try again later.')
        }
      } catch (error) {
        console.error('Failed to fetch users:', error)
        setError('Could not load user data. Please try again later.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchCommunicationData()
    checkScreenSize()
    window.addEventListener('resize', checkScreenSize)
    return () => window.removeEventListener('resize', checkScreenSize)
  }, [user.id])

  const checkScreenSize = () => {
    if (window.innerWidth < 768) {
      setShowSidebar(selectedConversation ? false : true)
    } else {
      // On desktop, always show sidebar but don't hide content area
      setShowSidebar(true)
    }
  }

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  useEffect(() => {
    if (selectedConversation) {
      const fetchMessages = async () => {
        try {
          const messages = await communicationService.getConversationMessages(
            selectedConversation.id
          )
          setSelectedConversationMessages(messages)
        } catch (error) {
          console.error('Failed to fetch conversation messages:', error)
          toast.error('Could not load messages. Please try again.')
        }
      }
      fetchMessages()
      if (window.innerWidth < 768) setShowSidebar(false)
    } else {
      setSelectedConversationMessages([])
      if (window.innerWidth < 768) setShowSidebar(true)
    }
  }, [selectedConversation])

  useEffect(() => {
    document.body.classList.add('theme-transition')
    return () => document.body.classList.remove('theme-transition')
  }, [])

  const handleSelectConversation = (conversationId) => {
    const selected = conversations.find((conv) => conv.id === conversationId)
    setSelectedConversation(selected)
    if (selected)
      lastUnreadCountsRef.current[selected.id] = selected.unreadCount || 0
  }

  const handleSendMessage = async (message) => {
    if (!selectedConversation) return
    try {
      const sentMessage = await communicationService.sendMessage({
        conversationId: selectedConversation.id,
        content: message,
      })
      setSelectedConversationMessages((prev) => [...prev, sentMessage])
      setConversations(
        conversations.map((conv) =>
          conv.id === selectedConversation.id
            ? {
                ...conv,
                Communications: conv.Communications
                  ? [...conv.Communications, sentMessage]
                  : [sentMessage],
                unreadCount: 0,
              }
            : conv
        )
      )
    } catch (error) {
      console.error('Failed to send message:', error)
      toast.error('Failed to send message. Please try again.')
    }
  }

  const refreshConversations = async () => {
    try {
      const conversationsData = await communicationService.getConversations()
      console.log('Raw conversations data:', conversationsData)
      
      if (!Array.isArray(conversationsData)) {
        console.error('Invalid conversations data format:', conversationsData)
        return
      }
      const formattedConversations = conversationsData.map((conv) => ({
        ...conv,
        participants: conv.Users || [],
        lastMessage:
          conv.Communications && conv.Communications.length > 0
            ? conv.Communications[conv.Communications.length - 1]
            : null,
      }))
      console.log('Formatted conversations:', formattedConversations)
      
      formattedConversations.forEach((newConv) => {
        const oldCount = lastUnreadCountsRef.current[newConv.id] || 0
        const newCount = newConv.unreadCount || 0
        if (newCount > oldCount && newConv.id !== selectedConversation?.id) {
          const sender = newConv.Users?.find(
            (u) => u.id === newConv.lastMessage?.senderId
          )
          const senderName = sender?.fullName || sender?.name || 'Someone'
          toast.info(`New message from ${senderName} in conversation`)
          lastUnreadCountsRef.current[newConv.id] = newCount
        }
      })
      setConversations(formattedConversations)
    } catch (error) {
      console.error('Failed to refresh conversations:', error)
    }
  }

  const handleCreateConversation = async () => {
    if (!recipients.length || !newMessageContent.trim()) return
    try {
      const conversationData = {
        type: recipients.length === 1 ? 'direct' : 'group',
        title:
          recipients.length > 1
            ? groupName ||
              `Group with ${recipients
                .map((r) => r.fullName || r.name)
                .join(', ')}`
            : undefined,
        participantIds: recipients.map((r) => r.id),
        initialMessage: newMessageContent.trim(),
      }
      const newConversation = await communicationService.createConversation(
        conversationData
      )
      if (newConversation) {
        setConversations([newConversation, ...conversations])
        setSelectedConversation(newConversation)
        if (
          newConversation.Communications &&
          newConversation.Communications.length > 0
        ) {
          setSelectedConversationMessages(newConversation.Communications)
        }
      }
      setRecipients([])
      setNewMessageContent('')
      setGroupName('')
      setShowComposeModal(false)
      toast.success('Conversation created successfully')
    } catch (error) {
      console.error('Failed to create conversation:', error)
      toast.error('Failed to create conversation. Please try again.')
    }
  }

  useEffect(() => {
    refreshConversations()
    pollingIntervalRef.current = setInterval(() => {
      refreshConversations()
      if (selectedConversation)
        fetchConversationMessages(selectedConversation.id)
    }, pollingInterval)
    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current)
    }
  }, [selectedConversation, pollingInterval])

  const fetchConversationMessages = async (conversationId) => {
    if (!conversationId) return
    try {
      const messages = await communicationService.getConversationMessages(
        conversationId
      )
      if (
        JSON.stringify(messages) !==
        JSON.stringify(selectedConversationMessages)
      ) {
        setSelectedConversationMessages(messages)
        if (messages.length > 0) {
          const lastMessage = messages[messages.length - 1]
          if (lastMessage.senderId !== user.id) {
            await communicationService.markMessagesAsRead(
              conversationId,
              lastMessage.id
            )
          }
        }
      }
    } catch (error) {
      console.error('Failed to fetch conversation messages:', error)
    }
  }

  const handleCreateAnnouncementSuccess = (newAnnouncement) => {
    if (!newAnnouncement) return
    setAnnouncements([newAnnouncement, ...announcements])
  }

  const formatConversationForChatWindow = () => {
    if (!selectedConversation) return null
    return {
      ...selectedConversation,
      messages: selectedConversationMessages,
      participants: selectedConversation.Users || [],
    }
  }

  const formattedConversations = conversations
    .filter((conv) => conv.type !== 'announcement')
    .map((conv) => ({
      ...conv,
      participants: conv.Users || [],
      lastMessage:
        conv.Communications?.[conv.Communications?.length - 1] || null,
    }))

  const handleBackToList = () => {
    setShowSidebar(true)
    setSelectedConversation(null)
  }

  const handleAddParticipant = async (userId) => {
    if (!selectedConversation) return
    try {
      await communicationService.addParticipantsToConversation(
        selectedConversation.id,
        [userId]
      )
      toast.success('Participant added successfully')
      refreshConversations()
      // Update the selected conversation
      const updatedConv = await communicationService.getConversations()
      const updated = updatedConv.find((c) => c.id === selectedConversation.id)
      if (updated) setSelectedConversation(updated)
    } catch (error) {
      console.error('Failed to add participant:', error)
      toast.error('Failed to add participant. Please try again.')
    }
  }

  const handleDeleteConversation = async (conversationId) => {
    if (!conversationId) return

    if (
      !window.confirm(
        'Are you sure you want to delete this group? This action cannot be undone.'
      )
    ) {
      return
    }

    try {
      await communicationService.deleteConversation(conversationId)

      setConversations(
        conversations.filter((conv) => conv.id !== conversationId)
      )

      if (selectedConversation?.id === conversationId) {
        setSelectedConversation(null)
        setSelectedConversationMessages([])
      }

      toast.success('Group deleted successfully')

      if (window.innerWidth < 768) {
        setShowSidebar(true)
      }
    } catch (error) {
      console.error('Failed to delete group:', error)
      toast.error('Failed to delete group. Please try again.')
    }
  }

  const handleRemoveParticipant = async (userId) => {
    if (!selectedConversation) return
    try {
      await communicationService.removeParticipantFromConversation(
        selectedConversation.id,
        userId
      )
      toast.success('Participant removed successfully')
      refreshConversations()
      // Update the selected conversation
      const updatedConv = await communicationService.getConversations()
      const updated = updatedConv.find((c) => c.id === selectedConversation.id)
      if (updated) setSelectedConversation(updated)
    } catch (error) {
      console.error('Failed to remove participant:', error)
      toast.error('Failed to remove participant. Please try again.')
    }
  }

  return (
    <div className="flex flex-col h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <div className="p-2 md:p-4 border-b border-[var(--border-light)] bg-[var(--bg-secondary)] flex items-center justify-between">
        <div className="flex space-x-2">
          <button
            className={`px-3 py-2 md:px-4 md:py-2 rounded-[var(--radius-lg)] text-sm md:text-base ${
              activeTab === 'messages'
                ? 'bg-[var(--status-success-bg)] text-[var(--status-success-text)] font-medium'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-tertiary)]'
            }`}
            onClick={() => setActiveTab('messages')}
          >
            Messages
          </button>
          <button
            className={`px-3 py-2 md:px-4 md:py-2 rounded-[var(--radius-lg)] text-sm md:text-base ${
              activeTab === 'announcements'
                ? 'bg-[var(--status-success-bg)] text-[var(--status-success-text)] font-medium'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-tertiary)]'
            }`}
            onClick={() => setActiveTab('announcements')}
          >
            Announcements
          </button>
        </div>
      </div>

      {isLoading && !selectedConversation ? (
        <div className="flex-1 flex justify-center items-center">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[var(--bg-accent)]"></div>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          {activeTab === 'messages' && (
            <div className="flex w-full">
              <div
                className={`w-full md:w-1/3 border-r border-[var(--border-light)] overflow-y-auto bg-[var(--bg-secondary)] ${
                  selectedConversation ? 'hidden md:block' : 'block'
                }`}
              >
                <DirectMessages
                  conversations={formattedConversations}
                  selectedId={selectedConversation?.id}
                  onSelectConversation={handleSelectConversation}
                  currentUserId={user.id}
                  allUsers={users}
                />
              </div>
              <div
                className={`w-full md:w-2/3 ${
                  selectedConversation ? 'block' : 'hidden md:block'
                }`}
              >
                {selectedConversation ? (
                  <ChatWindow
                    conversation={formatConversationForChatWindow()}
                    currentUserId={user.id}
                    onBackToList={handleBackToList}
                    onDelete={handleDeleteConversation}
                    onSendMessage={handleSendMessage}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-[var(--text-muted)]">
                    <div className="p-4 rounded-full bg-[var(--bg-tertiary)]">
                      <svg
                        style={{
                          width: '48px',
                          height: '48px',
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
                    </div>
                    <h3 className="mt-2 text-lg">No conversation selected</h3>
                    <p className="mt-4 max-w-md text-center">
                      Select an existing conversation or start a new one to
                      begin messaging
                    </p>
                    <button
                      onClick={() => setShowComposeModal(true)}
                      className="mt-4 px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)]"
                    >
                      Start New Conversation
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
          {activeTab === 'announcements' && (
            <div className="w-full overflow-y-auto p-4">
              <GeneralAnnouncements
                announcements={announcements}
                currentUserId={user.id}
                isAdmin={user.role === 'admin' || user.role === 'manager'}
                onCreateAnnouncement={handleCreateAnnouncementSuccess}
              />
            </div>
          )}
        </div>
      )}

      {/* New Message Modal */}
      {showComposeModal && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] w-full max-w-md p-4 md:p-6">
              <div className="flex justify-between items-center mb-4 md:mb-6">
                <h2 className="text-base md:text-lg font-medium">
                  New Message
                </h2>
                <button
                  onClick={() => setShowComposeModal(false)}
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
              <div className="space-y-4 md:space-y-6">
                <div>
                  <label className="block mb-2 font-medium text-sm md:text-base">
                    To:
                  </label>
                  <div className="flex flex-wrap gap-2 p-2 md:p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] min-h-10 md:min-h-12 bg-[var(--bg-tertiary)]">
                    {recipients.map((recipient) => (
                      <div
                        key={recipient.id}
                        className="flex items-center bg-[var(--bg-accent)] text-[var(--text-on-accent)] rounded-full px-2 md:px-3 py-1 text-xs md:text-sm"
                      >
                        <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-xs mr-1 md:mr-2">
                          {(recipient.name || recipient.fullName || 'U').charAt(
                            0
                          )}
                        </div>
                        <span className="truncate max-w-16 md:max-w-xs">
                          {recipient.name || recipient.fullName || 'User'}
                        </span>
                        <button
                          onClick={() =>
                            setRecipients(
                              recipients.filter((r) => r.id !== recipient.id)
                            )
                          }
                          className="ml-1 md:ml-2 hover:text-[var(--text-muted)] p-1"
                        >
                          <svg
                            style={{
                              width: '12px',
                              height: '12px',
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
                    <select
                      className="flex-grow border-none min-w-16 bg-[var(--bg-tertiary)] text-[var(--text-primary)] focus:outline-none text-sm md:text-base"
                      value=""
                      onChange={(e) => {
                        const selectedUserId = String(e.target.value)
                        const selectedUser = users.find(
                          (u) => String(u.id) === selectedUserId
                        )
                        if (
                          selectedUser &&
                          !recipients.some((r) => r.id === selectedUser.id)
                        ) {
                          setRecipients([...recipients, selectedUser])
                        }
                      }}
                    >
                      <option value="">Add recipient...</option>
                      {users && users.length > 0 ? (
                        users
                          .filter((u) => !recipients.some((r) => r.id === u.id))
                          .map((user) => (
                            <option key={user.id} value={String(user.id)}>
                              {user.name ||
                                user.fullName ||
                                user.email ||
                                'User'}
                            </option>
                          ))
                      ) : (
                        <option disabled>No users available</option>
                      )}
                    </select>
                  </div>
                </div>

                {/* Group name field - only show when multiple recipients */}
                {recipients.length > 1 && (
                  <div>
                    <label className="block mb-2 text-left font-medium text-sm md:text-base">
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

                <div>
                  <label className="block mb-2 font-medium text-sm md:text-base">
                    Message:
                  </label>
                  <textarea
                    className="w-full p-2 md:p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)] text-sm md:text-base"
                    style={{ minHeight: '6rem', maxHeight: '12rem' }}
                    value={newMessageContent}
                    onChange={(e) => setNewMessageContent(e.target.value)}
                    placeholder="Type your message here..."
                  />
                </div>
                <div className="flex justify-end gap-2 md:gap-3">
                  <button
                    onClick={() => setShowComposeModal(false)}
                    className="px-3 py-1 md:px-4 md:py-2 rounded-[var(--radius-lg)] border border-[var(--border-light)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] text-sm md:text-base"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateConversation}
                    disabled={!recipients.length || !newMessageContent.trim()}
                    className="px-3 py-1 md:px-4 md:py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] disabled:bg-[var(--border-light)] disabled:text-[var(--text-muted)] text-sm md:text-base"
                  >
                    {recipients.length > 1 ? 'Create Group' : 'Send Message'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Group Participants Modal */}
      {showParticipantsModal && selectedConversation && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] w-full max-w-md p-4 md:p-6">
              <div className="flex justify-between items-center mb-4 md:mb-6">
                <h2 className="text-base md:text-lg font-medium">
                  Group Participants
                </h2>
                <button
                  onClick={() => setShowParticipantsModal(false)}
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

              {/* Current participants */}
              <div className="mb-4">
                <h3 className="text-sm font-medium mb-2">Current members:</h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {(selectedConversation.Users || []).map((participant) => (
                    <div
                      key={participant.id}
                      className="flex items-center justify-between p-2 bg-[var(--bg-tertiary)] rounded-[var(--radius-lg)]"
                    >
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-sm mr-2">
                          {(
                            participant.fullName ||
                            participant.name ||
                            '?'
                          ).charAt(0)}
                        </div>
                        <span>
                          {participant.fullName ||
                            participant.name ||
                            participant.email ||
                            'User'}
                        </span>
                      </div>
                      {participant.id !== user.id && (
                        <button
                          onClick={() =>
                            handleRemoveParticipant(participant.id)
                          }
                          className="text-[var(--text-muted)] hover:text-[var(--status-error-text)] p-1"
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
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Add new participants */}
              <div>
                <h3 className="text-sm font-medium mb-2">Add new members:</h3>
                <select
                  className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] text-[var(--text-primary)] focus:outline-none text-sm"
                  onChange={(e) => {
                    const selectedUserId = String(e.target.value)
                    if (selectedUserId) handleAddParticipant(selectedUserId)
                    e.target.value = '' // Reset select after selection
                  }}
                >
                  <option value="">Select a user to add...</option>
                  {users
                    .filter(
                      (u) =>
                        !selectedConversation.Users?.some((p) => p.id === u.id)
                    )
                    .map((user) => (
                      <option key={user.id} value={String(user.id)}>
                        {user.fullName || user.name || user.email || 'User'}
                      </option>
                    ))}
                </select>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => setShowParticipantsModal(false)}
                  className="px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] text-sm"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Communications