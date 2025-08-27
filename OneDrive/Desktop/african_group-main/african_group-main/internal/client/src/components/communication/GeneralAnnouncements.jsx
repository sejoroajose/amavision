import { useState, useEffect } from 'react'
import Card from '../common/Card'
import Avatar from '../common/Avatar'
import Button from '../common/Button'
import Modal from '../common/Modal'
import useAuth from '../../hooks/useAuth'
import departmentService from '../../services/departmentService'
import communicationService from '../../services/communicationService'
import {
  PlusCircle,
  Globe,
  Building,
  ThumbsUp,
  MessageCircle,
  Eye,
  Share2,
  AlertCircle,
} from 'lucide-react'

const GeneralAnnouncements = ({
  announcements = [],
  currentUserId,
  isAdmin = false,
  onCreateAnnouncement,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newAnnouncement, setNewAnnouncement] = useState('')
  const [title, setTitle] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [isGlobal, setIsGlobal] = useState(false)
  const [departments, setDepartments] = useState([])
  const [expandedAnnouncementId, setExpandedAnnouncementId] = useState(null)
  const { user } = useAuth()

  useEffect(() => {
    if (isAdmin) {
      const fetchDepartments = async () => {
        try {
          const deptData = await departmentService.getAllDepartments()
          setDepartments(deptData)
        } catch (error) {
          console.error('Failed to fetch departments:', error)
        }
      }
      fetchDepartments()
    }
  }, [isAdmin])

  const handleCreateAnnouncement = async () => {
    if (!newAnnouncement.trim() || !title.trim()) return
    if (!isGlobal && !departmentId) return
    try {
      const announcementData = {
        title: title.trim(),
        content: newAnnouncement.trim(),
        departmentId: isGlobal ? null : parseInt(departmentId),
        isGlobal: isGlobal,
      }
      const announcement = await communicationService.createAnnouncement(
        announcementData
      )
      if (onCreateAnnouncement && announcement) {
        onCreateAnnouncement(announcement)
      }
      setNewAnnouncement('')
      setTitle('')
      setDepartmentId('')
      setIsGlobal(false)
      setIsModalOpen(false)
    } catch (error) {
      console.error('Failed to create announcement:', error)
    }
  }

  const formatAnnouncementContent = (announcement) => announcement.content || ''

  const toggleExpandAnnouncement = (id) => {
    if (expandedAnnouncementId === id) {
      setExpandedAnnouncementId(null)
    } else {
      setExpandedAnnouncementId(id)
    }
    if (!hasUserRead(id)) {
      markAsRead(id)
    }
  }

  const hasUserRead = (announcementId) => {
    const announcement = announcements.find((a) => a.id === announcementId)
    return announcement?.readBy?.includes(currentUserId) || false
  }

  const markAsRead = (announcementId) => {
    communicationService
      .markAnnouncementAsRead(announcementId, currentUserId)
      .catch((error) =>
        console.error('Failed to mark announcement as read:', error)
      )
  }

  const getReadCount = (announcement) =>
    announcement.readCount || announcement.readBy?.length || 0

  const getLikeCount = (announcement) =>
    announcement.likeCount || announcement.likedBy?.length || 0

  const getCommentCount = (announcement) => announcement.commentCount || 0

  const handleLike = (announcementId) => {
    communicationService
      .toggleAnnouncementLike(announcementId, currentUserId)
      .catch((error) => console.error('Failed to toggle like:', error))
  }

  const hasUserLiked = (announcementId) => {
    const announcement = announcements.find((a) => a.id === announcementId)
    return announcement?.likedBy?.includes(currentUserId) || false
  }

  const getFormattedDate = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now - date)
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    if (diffDays === 0) {
      return `Today at ${date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`
    } else if (diffDays === 1) {
      return 'Yesterday'
    } else if (diffDays < 7) {
      return `${diffDays} days ago`
    } else {
      return date.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    }
  }

  return (
    <div className="bg-[var(--bg-primary)] text-[var(--text-primary)] p-4 text-left">
      {isAdmin && (
        <div className="flex justify-end mb-4">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2 rounded-full bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] flex items-center gap-2"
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
                d="M12 4v16m8-8H4"
              />
            </svg>
            Create Announcement
          </button>
        </div>
      )}

      {announcements.length > 0 ? (
        announcements.map((announcement) => {
          const isExpanded = expandedAnnouncementId === announcement.id
          const isRead = hasUserRead(announcement.id)
          const isLiked = hasUserLiked(announcement.id)
          const announcementContent = formatAnnouncementContent(announcement)
          const isLongContent = announcementContent.length > 300
          const displayContent =
            isExpanded || !isLongContent
              ? announcementContent
              : `${announcementContent.substring(0, 300)}...`

          return (
            <div
              key={announcement.id}
              className={`my-4 p-4 rounded-[var(--radius-lg)] bg-[var(--bg-secondary)] border border-[var(--border-light)] shadow-[var(--shadow-sm)] ${
                isRead ? '' : 'border-[var(--status-success-border)]'
              }`}
            >
              <div className="flex items-start">
                <div className="w-10 h-10 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-lg mr-3">
                  {announcement.sender?.avatar ||
                  announcement.Users?.[0]?.avatar ? (
                    <img
                      src={
                        announcement.sender?.avatar ||
                        announcement.Users?.[0]?.avatar
                      }
                      alt={
                        announcement.sender?.fullName ||
                        announcement.Users?.[0]?.fullName ||
                        'A'
                      }
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    (
                      announcement.sender?.fullName ||
                      announcement.Users?.[0]?.fullName ||
                      'A'
                    ).charAt(0)
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium">
                        {announcement.sender?.fullName ||
                          announcement.Users?.[0]?.fullName ||
                          'System'}
                      </h3>
                      <div className="text-sm text-[var(--text-muted)] flex items-center">
                        <span>
                          {getFormattedDate(
                            announcement.createdAt || announcement.timestamp
                          )}
                        </span>
                        <span className="mx-2">•</span>
                        <div className="flex items-center">
                          {announcement.isGlobal || !announcement.Department ? (
                            <svg
                              style={{
                                width: '14px',
                                height: '14px',
                                stroke: 'currentColor',
                                strokeWidth: 2,
                                fill: 'none',
                              }}
                              viewBox="0 0 24 24"
                              className="mr-1"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 002-2V4.697M15.75 7.75a2.25 2.25 0 012.25-2.25h1.5a2.25 2.25 0 012.25 2.25v9.5a2.25 2.25 0 01-2.25 2.25h-9.5a2.25 2.25 0 01-2.25-2.25v-1.5m-6-6h6m-3 3v6"
                              />
                            </svg>
                          ) : (
                            <svg
                              style={{
                                width: '14px',
                                height: '14px',
                                stroke: 'currentColor',
                                strokeWidth: 2,
                                fill: 'none',
                              }}
                              viewBox="0 0 24 24"
                              className="mr-1"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                              />
                            </svg>
                          )}
                          <span>
                            {announcement.Department?.name
                              ? `${announcement.Department.name}`
                              : 'Global Announcement'}
                          </span>
                        </div>
                      </div>
                    </div>
                    {!isRead && (
                      <span className="bg-[var(--status-info-bg)] text-[var(--status-info-text)] text-xs rounded-full px-2 py-1">
                        New
                      </span>
                    )}
                  </div>
                  <div className="my-4">
                    <div className="font-semibold my-3 flex items-center text-lg">
                      {announcement.isUrgent && (
                        <svg
                          style={{
                            width: '18px',
                            height: '18px',
                            stroke: 'var(--status-error-text)',
                            strokeWidth: 2,
                            fill: 'none',
                          }}
                          viewBox="0 0 24 24"
                          className="mr-2"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                          />
                        </svg>
                      )}
                      {announcement.title}
                    </div>
                    <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]">
                      <div>{displayContent}</div>
                      {isLongContent && (
                        <button
                          className="mt-2 font-medium"
                          style={{ color: 'var(--status-info-text)' }}
                          onClick={() =>
                            toggleExpandAnnouncement(announcement.id)
                          }
                        >
                          {isExpanded ? 'Show less' : 'Read more'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="my-4 flex items-center justify-between py-3 border-t border-[var(--border-light)]">
                    <div className="flex items-center gap-6">
                      <button
                        className={`flex items-center text-sm ${
                          isLiked
                            ? 'text-[var(--status-info-text)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                        onClick={() => handleLike(announcement.id)}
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
                          className="mr-1"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m0-10V5a2 2 0 012-2h.095c.5 0 .905.405.905.905 0 .714-.211 1.412-.608 2.006L7 10v0m0 10h-2a2 2 0 01-2-2v-8a2 2 0 012-2h2"
                          />
                        </svg>
                        <span>{getLikeCount(announcement)}</span>
                      </button>
                      <button className="flex items-center text-sm text-[var(--text-muted)]">
                        <svg
                          style={{
                            width: '16px',
                            height: '16px',
                            stroke: 'currentColor',
                            strokeWidth: 2,
                            fill: 'none',
                          }}
                          viewBox="0 0 24 24"
                          className="mr-1"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                          />
                        </svg>
                        <span>{getCommentCount(announcement)}</span>
                      </button>
                      <div className="flex items-center text-sm text-[var(--text-muted)]">
                        <svg
                          style={{
                            width: '16px',
                            height: '16px',
                            stroke: 'currentColor',
                            strokeWidth: 2,
                            fill: 'none',
                          }}
                          viewBox="0 0 24 24"
                          className="mr-1"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                        <span>{getReadCount(announcement)}</span>
                      </div>
                    </div>
                    <button className="text-[var(--text-muted)]">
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
                          d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m2.632 2.684C11.114 13.746 11 14.202 11 14.684c0 .482.114.938.316 1.342m2.632-2.684C13.746 13.114 13.29 13 12.808 13c-.482 0-.938.114-1.342.316m2.684-2.632C14.554 10.886 15.01 11 15.492 11c.482 0 .938-.114 1.342-.316"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 19l-7-7 7-7"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        })
      ) : (
        <div className="p-6 rounded-[var(--radius-lg)] bg-[var(--bg-secondary)] border border-[var(--border-light)] shadow-[var(--shadow-md)] text-center">
          <div className="inline-flex p-3 rounded-full bg-[var(--bg-tertiary)]">
            <svg
              style={{
                width: '24px',
                height: '24px',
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
          </div>
          <p className="mt-2 text-lg text-[var(--text-muted)]">
            No announcements available
          </p>
          {isAdmin && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-4 px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)]"
            >
              Create First Announcement
            </button>
          )}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] max-w-lg w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-medium">Create Announcement</h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
              <div className="space-y-4 text-left">
                <div>
                  <label className="block mb-2 font-medium">
                    Announcement Type:
                  </label>
                  <div className="flex items-center p-3 rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] gap-6">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        checked={!isGlobal}
                        onChange={() => setIsGlobal(false)}
                        className="mr-2"
                        style={{ accentColor: 'var(--bg-accent)' }}
                      />
                      <div className="flex items-center">
                        <svg
                          style={{
                            width: '16px',
                            height: '16px',
                            stroke: 'var(--text-muted)',
                            strokeWidth: 2,
                            fill: 'none',
                          }}
                          viewBox="0 0 24 24"
                          className="mr-1"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                          />
                        </svg>
                        <span>Department Specific</span>
                      </div>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        checked={isGlobal}
                        onChange={() => setIsGlobal(true)}
                        className="mr-2"
                        style={{ accentColor: 'var(--bg-accent)' }}
                      />
                      <div className="flex items-center">
                        <svg
                          style={{
                            width: '16px',
                            height: '16px',
                            stroke: 'var(--text-muted)',
                            strokeWidth: 2,
                            fill: 'none',
                          }}
                          viewBox="0 0 24 24"
                          className="mr-1"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 002-2V4.697M15.75 7.75a2.25 2.25 0 012.25-2.25h1.5a2.25 2.25 0 012.25 2.25v9.5a2.25 2.25 0 01-2.25 2.25h-9.5a2.25 2.25 0 01-2.25-2.25v-1.5m-6-6h6m-3 3v6"
                          />
                        </svg>
                        <span>Global Announcement</span>
                      </div>
                    </label>
                  </div>
                </div>
                {!isGlobal && (
                  <div>
                    <label className="block mb-2 font-medium">
                      Department:
                    </label>
                    <select
                      className="w-full p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      required={!isGlobal}
                    >
                      <option value="">Select Department</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block mb-2 font-medium">Title:</label>
                  <input
                    type="text"
                    className="w-full p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter a clear, descriptive title"
                  />
                </div>
                <div>
                  <label className="block mb-2 font-medium">Content:</label>
                  <textarea
                    className="w-full p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
                    style={{ minHeight: '8rem' }}
                    value={newAnnouncement}
                    onChange={(e) => setNewAnnouncement(e.target.value)}
                    placeholder="Write your announcement details here..."
                    rows={6}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-[var(--radius-lg)] border border-[var(--border-light)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateAnnouncement}
                    disabled={
                      !newAnnouncement.trim() ||
                      !title.trim() ||
                      (!isGlobal && !departmentId)
                    }
                    className="px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] disabled:bg-[var(--border-light)] disabled:text-[var(--text-muted)]"
                  >
                    Post Announcement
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

export default GeneralAnnouncements
