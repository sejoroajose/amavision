import api from './api'

/**
 * Communication Service for handling messaging and conversation functionality
 */
class CommunicationService {
  /**
   * Get all conversations for the current user
   * @returns {Promise<Array>} - Array of conversations
   */
  async getConversations() {
    try {
      const response = await api.get('/communications/conversations')

      let conversations = []

      if (Array.isArray(response)) {
        conversations = response
      } else if (response && response.data && Array.isArray(response.data)) {
        conversations = response.data
      } else {
        console.error('Unexpected response format:', response)
        conversations = []
      }

      return conversations.map((conv) => {
        return {
          ...conv,
          lastMessage:
            conv.Communications && conv.Communications.length > 0
              ? conv.Communications[conv.Communications.length - 1]
              : null,
        }
      })
    } catch (error) {
      console.error('Error fetching conversations:', error)
      throw error
    }
  }

  /**
   * Create a new conversation
   * @param {Object} conversationData - The conversation data
   * @returns {Promise<Object>} - The created conversation
   */
  async createConversation(conversationData) {
    try {
      // Format data for the backend API
      const backendData = {
        title: conversationData.title || '',
        type: conversationData.type || 'direct',
        participantIds: conversationData.participantIds || [],
        departmentId: conversationData.departmentId,
        initialMessage: conversationData.initialMessage?.content || '',

        adminId:
          conversationData.type === 'group' ? conversationData.creatorId : null,
      }

      const response = await api.post(
        '/communications/conversations',
        backendData
      )
      return response.data || response
    } catch (error) {
      console.error('Error creating conversation:', error)
      throw error
    }
  }

  /**
   * Get messages from a specific conversation
   * @param {string} conversationId - The ID of the conversation
   * @param {Object} options - Optional query parameters like limit and before
   * @returns {Promise<Array>} - Array of messages
   */
  async getConversationMessages(conversationId, options = {}) {
    try {
      const queryParams = new URLSearchParams()
      if (options.limit) queryParams.append('limit', options.limit)
      if (options.before) queryParams.append('before', options.before)

      const url = `/communications/conversations/${conversationId}/messages${
        queryParams.toString() ? `?${queryParams.toString()}` : ''
      }`

      const response = await api.get(url)
      return response.data || response
    } catch (error) {
      console.error('Error fetching conversation messages:', error)
      throw error
    }
  }

  /**
   * Send a message to a conversation
   * @param {Object} messageData - The message data
   * @returns {Promise<Object>} - The created message
   */
  async sendMessage(messageData) {
    try {
      // Validate required fields
      if (!messageData.content) {
        throw new Error('Message content is required')
      }
      if (!messageData.conversationId) {
        throw new Error('Conversation ID is required')
      }

      // Format the message for the backend API
      const backendMessage = {
        content: messageData.content,
        conversationId: messageData.conversationId,
      }

      const response = await api.post(
        '/communications/messages',
        backendMessage
      )
      return response.data || response
    } catch (error) {
      console.error('Error sending message:', error)
      throw error
    }
  }

  /**
   * Add participants to a conversation
   * @param {string} conversationId - The ID of the conversation
   * @param {Array} participantIds - Array of user IDs to add
   * @returns {Promise<Object>} - The updated conversation
   */
  async addParticipantsToConversation(conversationId, participantIds) {
    try {
      const response = await api.post(
        `/communications/conversations/${conversationId}/participants`,
        { participantIds }
      )
      return response.data || response
    } catch (error) {
      console.error('Error adding participants:', error)
      throw error
    }
  }

  /**
   * Remove a participant from a conversation
   * @param {string} conversationId - The ID of the conversation
   * @param {string} userId - The ID of the user to remove
   * @returns {Promise<Object>} - The updated conversation or confirmation message
   */
  async removeParticipantFromConversation(conversationId, userId) {
    try {
      const response = await api.delete(
        `/communications/conversations/${conversationId}/participants/${userId}`
      )
      return response.data || response
    } catch (error) {
      console.error('Error removing participant:', error)
      throw error
    }
  }

  /**
   * Get all announcements
   * @param {Object} options - Optional filters like departmentId
   * @returns {Promise<Array>} - Array of announcements
   */
  async getAnnouncements(options = {}) {
    try {
      const queryParams = new URLSearchParams()
      if (options.departmentId)
        queryParams.append('departmentId', options.departmentId)

      const url = `/communications/announcements${
        queryParams.toString() ? `?${queryParams.toString()}` : ''
      }`

      const response = await api.get(url)
      return response.data || response
    } catch (error) {
      console.error('Error fetching announcements:', error)
      throw error
    }
  }

  /**
   * Create a new announcement
   * @param {Object} announcementData - The announcement data
   * @returns {Promise<Object>} - The created announcement
   */
  async createAnnouncement(announcementData) {
    try {
      const backendData = {
        title: announcementData.title || 'Announcement',
        content: announcementData.content,
        departmentId: announcementData.departmentId,
        isGlobal: announcementData.isGlobal || false,
      }

      const response = await api.post(
        '/communications/announcements',
        backendData
      )
      return response.data || response
    } catch (error) {
      console.error('Error creating announcement:', error)
      throw error
    }
  }

  /**
   * Update a message
   * @param {string} messageId - The ID of the message to update
   * @param {Object} messageData - The updated message data
   * @returns {Promise<Object>} - The updated message
   */
  async updateMessage(messageId, messageData) {
    try {
      const response = await api.put(`/communications/messages/${messageId}`, {
        content: messageData.content,
      })
      return response.data || response
    } catch (error) {
      console.error('Error updating message:', error)
      throw error
    }
  }

  /**
   * Delete a message
   * @param {string} messageId - The ID of the message to delete
   * @returns {Promise<Object>} - The response
   */
  async deleteMessage(messageId) {
    try {
      const response = await api.delete(`/communications/messages/${messageId}`)
      return response.data || response
    } catch (error) {
      console.error('Error deleting message:', error)
      throw error
    }
  }

  /**
   * Mark messages in a conversation as read
   * @param {string} conversationId - The ID of the conversation
   * @param {string} messageId - The ID of the last message to mark as read
   * @returns {Promise<Object>} - The response
   */
  async markMessagesAsRead(conversationId, messageId) {
    try {
      const response = await api.post(
        `/communications/conversations/${conversationId}/read`,
        { messageId }
      )
      return response.data || response
    } catch (error) {
      console.error('Error marking messages as read:', error)
      throw error
    }
  }

  /**
   * Update a conversation's title
   * @param {string} conversationId - The ID of the conversation
   * @param {string} title - The new title
   * @returns {Promise<Object>} - The updated conversation
   */
  async updateConversationTitle(conversationId, title) {
    try {
      const response = await api.put(
        `/communications/conversations/${conversationId}`,
        {
          title,
        }
      )
      return response.data || response
    } catch (error) {
      console.error('Error updating conversation title:', error)
      throw error
    }
  }

  /**
   * Delete a conversation (group)
   * @param {string} conversationId - The ID of the conversation to delete
   * @returns {Promise<Object>} - The response
   */
  async deleteConversation(conversationId) {
    try {
      const response = await api.delete(
        `/communications/conversations/${conversationId}`
      )
      return response.data || response
    } catch (error) {
      console.error('Error deleting conversation:', error)
      throw error
    }
  }
}



export default new CommunicationService()
