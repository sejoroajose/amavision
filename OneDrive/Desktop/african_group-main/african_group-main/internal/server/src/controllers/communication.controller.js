import { Op } from 'sequelize'
import Communication from '../models/Communication.js'
import Conversation from '../models/Conversation.js'
import ConversationParticipant from '../models/ConversationParticipant.js'
import User from '../models/User.js'
import Department from '../models/Department.js'

export const createConversation = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: 'User not authenticated' })
    }

    const { title, type, participantIds, departmentId, initialMessage } =
      req.body

    // Validate required fields
    if (!type) {
      return res.status(400).json({ message: 'Conversation type is required' })
    }

    if (type === 'direct' && (!participantIds || participantIds.length !== 1)) {
      return res.status(400).json({
        message:
          'Direct conversations require exactly one participant ID (besides yourself)',
      })
    }

    if (type === 'group' && (!participantIds || participantIds.length < 1)) {
      return res.status(400).json({
        message:
          'Group conversations require at least one participant (besides yourself)',
      })
    }

    if (type === 'department' && !departmentId) {
      return res.status(400).json({
        message: 'Department ID is required for department conversations',
      })
    }

    // Create the conversation
    const conversation = await Conversation.create({
      title,
      type,
      departmentId,
      isGlobal: type === 'announcement',
    })

    // Add current user as participant (and admin)
    await ConversationParticipant.create({
      conversationId: conversation.id,
      userId: req.user.id,
      isAdmin: true,
    })

    if (
      participantIds &&
      Array.isArray(participantIds) &&
      participantIds.length > 0
    ) {
      const validParticipantIds = participantIds.filter(
        (userId) =>
          userId != null && !isNaN(userId) && Number.isInteger(Number(userId))
      )

      if (validParticipantIds.length === 0) {
        return res
          .status(400)
          .json({ message: 'No valid participant IDs provided' })
      }

      const participantEntries = validParticipantIds.map((userId) => ({
        conversationId: conversation.id,
        userId: Number(userId), 
        isAdmin: false,
      }))

      await ConversationParticipant.bulkCreate(participantEntries)
    }

    // Create initial message if provided
    if (initialMessage && initialMessage.trim() !== '') {
      await Communication.create({
        content: initialMessage,
        senderId: req.user.id,
        conversationId: conversation.id,
      })
    }

    // Return the created conversation with participants
    const result = await Conversation.findByPk(conversation.id, {
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'email', 'avatar'],
          through: { attributes: [] }, 
        },
      ],
    })

    res.status(201).json(result)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getConversations = async (req, res) => {
  try {
    const userConversations = await ConversationParticipant.findAll({
      where: { userId: req.user.id },
      attributes: ['conversationId', 'lastReadMessageId'],
    })

    const conversationIds = userConversations.map((uc) => uc.conversationId)

    const lastReadMap = userConversations.reduce((map, uc) => {
      map[uc.conversationId] = uc.lastReadMessageId
      return map
    }, {})

    let departmentConversationIds = []
    if (req.user.departmentId) {
      const deptConversations = await Conversation.findAll({
        where: {
          type: 'department',
          departmentId: req.user.departmentId,
        },
        attributes: ['id'],
      })
      departmentConversationIds = deptConversations.map((dc) => dc.id)
    }

    const announcements = await Conversation.findAll({
      where: { isGlobal: true },
      attributes: ['id'],
    })

    const announcementIds = announcements.map((a) => a.id)

    const allAccessibleIds = [
      ...conversationIds,
      ...departmentConversationIds,
      ...announcementIds,
    ]

    const conversations = await Conversation.findAll({
      where: {
        id: { [Op.in]: allAccessibleIds },
      },
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'email', 'avatar'],
          through: { attributes: [] },
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
        {
          model: Communication,
          limit: 1,
          order: [['createdAt', 'DESC']],
          include: [
            {
              model: User,
              as: 'Sender',
              attributes: ['id', 'fullName', 'email', 'avatar'],
            },
          ],
        },
      ],
    })

    for (const conversation of conversations) {
      if (
        !conversation.Communications ||
        conversation.Communications.length === 0
      ) {
        conversation.dataValues.unreadCount = 0
        continue
      }

      const lastReadMessageId = lastReadMap[conversation.id]

      if (!lastReadMessageId) {
        const unreadCount = await Communication.count({
          where: {
            conversationId: conversation.id,
            senderId: { [Op.ne]: req.user.id },
          },
        })
        conversation.dataValues.unreadCount = unreadCount
      } else {
        const lastReadMessage = await Communication.findByPk(lastReadMessageId)

        if (lastReadMessage) {
          const unreadCount = await Communication.count({
            where: {
              conversationId: conversation.id,
              createdAt: { [Op.gt]: lastReadMessage.createdAt },
              senderId: { [Op.ne]: req.user.id },
            },
          })
          conversation.dataValues.unreadCount = unreadCount
        } else {
          conversation.dataValues.unreadCount = 0
        }
      }
    }

    conversations.sort((a, b) => {
      const aTime = a.Communications[0]?.createdAt?.getTime() || 0
      const bTime = b.Communications[0]?.createdAt?.getTime() || 0
      return bTime - aTime
    })

    res.status(200).json(conversations)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const sendMessage = async (req, res) => {
  try {
    const { conversationId, content } = req.body

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Message content is required' })
    }

    if (!conversationId) {
      return res.status(400).json({ message: 'Conversation ID is required' })
    }

    const isParticipant = await ConversationParticipant.findOne({
      where: {
        conversationId,
        userId: req.user.id,
      },
    })

    // Check if it's a department conversation the user has access to
    const isDepartmentMember = await Conversation.findOne({
      where: {
        id: conversationId,
        type: 'department',
        departmentId: req.user.departmentId,
      },
    })

    const isGlobal = await Conversation.findOne({
      where: {
        id: conversationId,
        isGlobal: true,
      },
    })

    if (!isParticipant && !isDepartmentMember && !isGlobal) {
      return res.status(403).json({
        message:
          'You do not have permission to send messages to this conversation',
      })
    }

    const message = await Communication.create({
      content,
      senderId: req.user.id,
      conversationId,
    })


    // Combine all recipients and remove duplicates
    const recipientIds = new Set([
      ...participants.map(p => p.userId),
      ...departmentMembers.map(u => u.id)
    ]);
    
    // Don't notify the sender
    recipientIds.delete(req.user.id);
    
    // Find the sender's name for the notification
    const sender = await User.findByPk(req.user.id, {
      attributes: ['fullName']
    });
    
    // Check for mentions in the message
    const mentionRegex = /@\[([^\]]+)\]\((\d+)\)/g;
    const mentions = [...content.matchAll(mentionRegex)].map(match => ({
      name: match[1],
      id: parseInt(match[2])
    }));
    
    // Send notifications to all recipients
    for (const userId of recipientIds) {
      // Check if user is mentioned
      const isMentioned = mentions.some(mention => mention.id === userId);
      
      if (isMentioned) {
        // Send special mention notification
        await sendNotificationToUser(userId, {
          type: 'message_mention',
          title: `${sender.fullName} mentioned you`,
          message: content.slice(0, 100) + (content.length > 100 ? '...' : ''),
          data: { 
            conversationId,
            messageId: message.id,
            senderId: req.user.id
          }
        });
      } else {
        // Send regular message notification
        await sendNotificationToUser(userId, {
          type: 'new_message',
          title: conversationId.type === 'direct' 
            ? `New message from ${sender.fullName}`
            : `New message in ${conversation.title || 'conversation'}`,
          message: content.slice(0, 100) + (content.length > 100 ? '...' : ''),
          data: { 
            conversationId,
            messageId: message.id,
            senderId: req.user.id
          }
        });
      }
    }I

    const messageWithSender = await Communication.findByPk(message.id, {
      include: [
        {
          model: User,
          as: 'Sender',
          attributes: ['id', 'fullName', 'email', 'avatar'],
        },
      ],
    })

    res.status(201).json(messageWithSender)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getConversationMessages = async (req, res) => {
  try {
    const { conversationId } = req.params
    const { limit = 50, before } = req.query

    const isParticipant = await ConversationParticipant.findOne({
      where: {
        conversationId,
        userId: req.user.id,
      },
    })

    const conversation = await Conversation.findByPk(conversationId)

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' })
    }

    const isDepartmentMember =
      conversation.type === 'department' &&
      conversation.departmentId === req.user.departmentId

    const isGlobal = conversation.isGlobal

    if (!isParticipant && !isDepartmentMember && !isGlobal) {
      return res.status(403).json({
        message: 'You do not have permission to view this conversation',
      })
    }

    const queryOptions = {
      where: { conversationId },
      include: [
        {
          model: User,
          as: 'Sender',
          attributes: ['id', 'fullName', 'email', 'avatar'],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit, 10),
    }

    // Add pagination if 'before' parameter exists
    if (before) {
      queryOptions.where.createdAt = { [Op.lt]: new Date(before) }
    }

    const messages = await Communication.findAll(queryOptions)

    // If participant, mark messages as read
    if (isParticipant && messages.length > 0) {
      const lastMessage = messages[0]
      await ConversationParticipant.update(
        { lastReadMessageId: lastMessage.id },
        {
          where: {
            conversationId,
            userId: req.user.id,
            [Op.or]: [
              { lastReadMessageId: null },
              { lastReadMessageId: { [Op.lt]: lastMessage.id } },
            ],
          },
        }
      )
    }

    res.status(200).json(messages.reverse()) // Reverse to get chronological order
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const markMessagesAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params
    const { messageId } = req.body

    if (!messageId) {
      return res.status(400).json({ message: 'Message ID is required' })
    }

    const message = await Communication.findByPk(messageId)

    if (!message || message.conversationId !== parseInt(conversationId)) {
      return res
        .status(404)
        .json({ message: 'Message not found in the specified conversation' })
    }

    await ConversationParticipant.update(
      { lastReadMessageId: messageId },
      {
        where: {
          conversationId,
          userId: req.user.id,
        },
      }
    )

    res.status(200).json({ success: true })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const addParticipants = async (req, res) => {
  try {
    const { conversationId } = req.params
    const { participantIds } = req.body

    if (
      !participantIds ||
      !Array.isArray(participantIds) ||
      participantIds.length === 0
    ) {
      return res
        .status(400)
        .json({ message: 'Valid participant IDs are required' })
    }

    const userParticipant = await ConversationParticipant.findOne({
      where: {
        conversationId,
        userId: req.user.id,
        isAdmin: true,
      },
    })

    if (!userParticipant && req.user.role !== 'admin') {
      return res.status(403).json({
        message:
          'You do not have permission to add participants to this conversation',
      })
    }

    const conversation = await Conversation.findByPk(conversationId)

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' })
    }

    if (conversation.type === 'direct') {
      await conversation.update({ type: 'group' })
    }

    const existingParticipants = await ConversationParticipant.findAll({
      where: {
        conversationId,
        userId: { [Op.in]: participantIds },
      },
    })

    const existingUserIds = existingParticipants.map((p) => p.userId)
    const newParticipantIds = participantIds.filter(
      (id) => !existingUserIds.includes(id)
    )

    if (newParticipantIds.length > 0) {
      const participantEntries = newParticipantIds.map((userId) => ({
        conversationId,
        userId,
        isAdmin: false,
      }))

      await ConversationParticipant.bulkCreate(participantEntries)
    }

    const updatedConversation = await Conversation.findByPk(conversationId, {
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'email', 'avatar'],
          through: { attributes: [] },
        },
      ],
    })

    res.status(200).json(updatedConversation)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const removeParticipant = async (req, res) => {
  try {
    const { conversationId, userId } = req.params

    const isSelf = parseInt(userId) === req.user.id

    if (!isSelf) {
      const userParticipant = await ConversationParticipant.findOne({
        where: {
          conversationId,
          userId: req.user.id,
          isAdmin: true,
        },
      })

      if (!userParticipant && req.user.role !== 'admin') {
        return res.status(403).json({
          message:
            'You do not have permission to remove participants from this conversation',
        })
      }
    }

    
    const result = await ConversationParticipant.destroy({
      where: {
        conversationId,
        userId,
      },
    })

    if (result === 0) {
      return res
        .status(404)
        .json({ message: 'Participant not found in conversation' })
    }

    const remainingParticipants = await ConversationParticipant.count({
      where: { conversationId },
    })

    
    const conversation = await Conversation.findByPk(conversationId)
    if (remainingParticipants === 1 && conversation.type === 'group') {
      await conversation.update({ type: 'direct' })
    }

    if (isSelf) {
      return res.status(200).json({ message: 'You have left the conversation' })
    }

    const updatedConversation = await Conversation.findByPk(conversationId, {
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'email', 'avatar'],
          through: { attributes: [] },
        },
      ],
    })

    res.status(200).json(updatedConversation)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const createAnnouncement = async (req, res) => {
  try {
    const { title, content, departmentId, isGlobal } = req.body

    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({
        message: 'Only admins and managers can create announcements',
      })
    }

    const conversation = await Conversation.create({
      title,
      type: 'announcement',
      departmentId,
      isGlobal: isGlobal || false,
    })

    await ConversationParticipant.create({
      conversationId: conversation.id,
      userId: req.user.id,
      isAdmin: true,
    })

    const message = await Communication.create({
      content,
      senderId: req.user.id,
      conversationId: conversation.id,
    })

    const announcement = await Conversation.findByPk(conversation.id, {
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'email', 'avatar'],
          through: { attributes: [] },
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
        {
          model: Communication,
          include: [
            {
              model: User,
              as: 'Sender',
              attributes: ['id', 'fullName', 'email', 'avatar'],
            },
          ],
        },
      ],
    })

    res.status(201).json(announcement)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getAnnouncements = async (req, res) => {
  try {
    const { departmentId } = req.query

    const whereCondition = {
      type: 'announcement',
    }

    if (departmentId) {
      whereCondition.departmentId = departmentId
    }

    if (req.user.role !== 'admin') {
      whereCondition[Op.or] = [
        { isGlobal: true },
        { departmentId: req.user.departmentId },
      ]
    }

    const announcements = await Conversation.findAll({
      where: whereCondition,
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'email', 'avatar'],
          through: { attributes: [] },
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
        {
          model: Communication,
          limit: 1,
          order: [['createdAt', 'DESC']],
          include: [
            {
              model: User,
              as: 'Sender',
              attributes: ['id', 'fullName', 'email', 'avatar'],
            },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    })

    res.status(200).json(announcements)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params

    const message = await Communication.findByPk(messageId)

    if (!message) {
      return res.status(404).json({ message: 'Message not found' })
    }

    if (message.senderId !== req.user.id && req.user.role !== 'admin') {
      const isConversationAdmin = await ConversationParticipant.findOne({
        where: {
          conversationId: message.conversationId,
          userId: req.user.id,
          isAdmin: true,
        },
      })

      if (!isConversationAdmin) {
        return res.status(403).json({
          message: 'You do not have permission to delete this message',
        })
      }
    }

    await message.destroy()

    res.status(200).json({ message: 'Message deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const updateMessage = async (req, res) => {
  try {
    const { messageId } = req.params
    const { content } = req.body

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Message content is required' })
    }

    const message = await Communication.findByPk(messageId)

    if (!message) {
      return res.status(404).json({ message: 'Message not found' })
    }

    if (message.senderId !== req.user.id) {
      return res.status(403).json({
        message: 'You can only edit your own messages',
      })
    }

    message.content = content
    await message.save()

    const updatedMessage = await Communication.findByPk(messageId, {
      include: [
        {
          model: User,
          as: 'Sender',
          attributes: ['id', 'fullName', 'email', 'avatar'],
        },
      ],
    })

    res.status(200).json(updatedMessage)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const updateConversation = async (req, res) => {
  try {
    const { conversationId } = req.params
    const { title } = req.body

    const conversation = await Conversation.findByPk(conversationId)

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' })
    }

    const isParticipant = await ConversationParticipant.findOne({
      where: {
        conversationId,
        userId: req.user.id,
        isAdmin: true,
      },
    })

    if (!isParticipant && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Only conversation admins can update the conversation',
      })
    }

    await conversation.update({ title })

    const updatedConversation = await Conversation.findByPk(conversationId, {
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'email', 'avatar'],
          through: { attributes: [] },
        },
      ],
    })

    res.status(200).json(updatedConversation)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}


export const deleteConversation = async (req, res) => {
  try {
    const { conversationId } = req.params
    const userId = req.user.id

    const conversation = await Conversation.findByPk(conversationId, {
      include: [{ model: User, attributes: ['id', 'role'] }],
    })

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' })
    }

    const isAdmin =
      conversation.adminId === userId ||
      req.user.role === 'admin' ||
      req.user.role === 'superadmin'

    if (!isAdmin) {
      return res
        .status(403)
        .json({
          message: 'You do not have permission to delete this conversation',
        })
    }

    await conversation.destroy()

    res.status(200).json({ message: 'Conversation deleted successfully' })
  } catch (error) {
    console.error('Error deleting conversation:', error)
    res.status(500).json({ message: 'Failed to delete conversation' })
  }
}