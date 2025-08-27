import React, { useState, useEffect } from 'react'
import { DragDropContext } from '@hello-pangea/dnd'
import TaskColumn from './TaskColumn'
import taskService from '../../services/taskService'
import userService from '../../services/userService'

const KanbanBoard = ({
  tasksByStatus,
  onDragEnd,
  onEditTask,
  onAddTask,
  onViewTaskDetails,
  onDeleteTask,
}) => {
  const [tasks, setTasks] = useState([])
  const [users, setUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isColumnView, setIsColumnView] = useState(window.innerWidth > 768)

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      try {
        const tasksData = await taskService.getAllTasks().catch((error) => {
          console.error('Failed to fetch tasks:', error)
          return []
        })

        const usersData = await userService.getAllUsers().catch((error) => {
          console.error('Failed to fetch users:', error)
          return []
        })

        setTasks(tasksData || [])
        setUsers(usersData || [])
      } catch (error) {
        console.error('Failed to fetch data:', error)
        setTasks([])
        setUsers([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()

    // Handle window resize
    const handleResize = () => {
      setIsColumnView(window.innerWidth > 768)
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const columns = [
    { id: 'to-do', title: 'To Do', type: 'to-do', statusColor: 'info' },
    {
      id: 'in-progress',
      title: 'In Progress',
      type: 'in-progress',
      statusColor: 'warning',
    },
    {
      id: 'completed',
      title: 'Completed',
      type: 'completed',
      statusColor: 'success',
    },
  ]

  const [activeTab, setActiveTab] = useState('to-do')

  // Toggle between column view options
  const toggleViewMode = () => {
    setIsColumnView(!isColumnView)
  }

  return (
    <div className="p-2 md:p-6 min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] rounded-lg md:rounded-xl border border-[var(--border-light)] shadow-md">
      <div className="p-2 md:p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 md:mb-6 p-3 md:p-5 rounded-lg bg-[var(--bg-secondary)] border-b border-[var(--border-light)] shadow-md">
          <div className="flex items-center space-x-3 mb-3 md:mb-0">
            <div className="p-2 rounded-lg bg-[var(--bg-tertiary)]">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4 6h16M4 12h16M4 18h7"
                  stroke="var(--text-primary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h2 className="text-xl md:text-2xl font-bold">Task Board</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={toggleViewMode}
              className="p-2 rounded-lg bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:bg-[var(--bg-accent)] hover:text-[var(--text-on-accent)] shadow-sm flex items-center"
              aria-label="Toggle view mode"
            >
              {isColumnView ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M2 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V4zM8 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1H9a1 1 0 01-1-1V4zM15 3a1 1 0 00-1 1v12a1 1 0 001 1h2a1 1 0 001-1V4a1 1 0 00-1-1h-2z" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              )}
            </button>
            <button
              onClick={onAddTask}
              className="px-3 md:px-4 py-2 rounded-lg bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] flex items-center space-x-1 md:space-x-2 shadow-sm hover:shadow-md transition-all"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" />
              </svg>
              <span>Add Task</span>
            </button>
            <button className="p-2 rounded-lg bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:bg-[var(--bg-accent)] hover:text-[var(--text-on-accent)] shadow-sm hidden md:block">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
              </svg>
            </button>
          </div>
        </div>

        {!isColumnView && (
          <div className="flex mb-4 border-b border-[var(--border-light)] overflow-x-auto">
            {columns.map((column) => (
              <button
                key={column.id}
                className={`py-2 px-4 text-sm font-medium whitespace-nowrap ${
                  activeTab === column.id
                    ? 'border-b-2 border-[var(--bg-accent)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
                onClick={() => setActiveTab(column.id)}
              >
                {column.title}
                {tasksByStatus[column.id]?.length > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-[var(--bg-tertiary)]">
                    {tasksByStatus[column.id]?.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--bg-accent)]"></div>
          </div>
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            {isColumnView ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                {columns.map((column) => (
                  <TaskColumn
                    key={column.id}
                    column={column}
                    tasks={tasksByStatus[column.id] || []}
                    onAddTask={() => onAddTask(column.id)}
                    onEditTask={onEditTask}
                    onViewDetails={onViewTaskDetails}
                    onDelete={onDeleteTask}
                    isMobile={!isColumnView}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col">
                {columns
                  .filter((column) => column.id === activeTab)
                  .map((column) => (
                    <TaskColumn
                      key={column.id}
                      column={column}
                      tasks={tasksByStatus[column.id] || []}
                      onAddTask={() => onAddTask(column.id)}
                      onEditTask={onEditTask}
                      onViewDetails={onViewTaskDetails}
                      onDelete={onDeleteTask}
                      isMobile={!isColumnView}
                    />
                  ))}
              </div>
            )}
          </DragDropContext>
        )}

        <div className="mt-6 pt-4 text-center border-t border-[var(--border-light)]">
          <p className="text-xs md:text-sm text-[var(--text-muted)]">
            Organized tasks for productive teams
          </p>
        </div>
      </div>
    </div>
  )
}

export default KanbanBoard
