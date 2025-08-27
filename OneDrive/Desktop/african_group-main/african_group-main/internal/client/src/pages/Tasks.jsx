import React, { useState, useEffect } from 'react'
import KanbanBoard from '../components/tasks/KanbanBoard'
import TaskForm from '../components/tasks/TaskForm'
import TaskDetails from '../components/tasks/TaskDetails'
import Modal from '../components/common/Modal'
import Loading from '../components/common/Loading'
import taskService from '../services/taskService'
import userService from '../services/userService'
import { useToast } from '../components/common/Toast'
import { KanbanThemeProvider } from '../context/KanbanThemeContext'

const Tasks = () => {
  const [tasks, setTasks] = useState([])
  const [users, setUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false)
  const [currentTask, setCurrentTask] = useState(null)
  const toast = useToast() 

  const statuses = ['to-do', 'in-progress', 'completed']

  useEffect(() => {
    fetchData()
    /* const refreshInterval = setInterval(() => {
      fetchData()
    }, 3000)

    return () => clearInterval(refreshInterval) */
  }, [])

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const tasksData = await taskService.getAllTasks().catch((error) => {
        console.error('Failed to fetch tasks:', error)
        toast.error('Failed to fetch tasks. Please try again.') 
        return []
      })

      const usersData = await userService.getAllUsers().catch((error) => {
        console.error('Failed to fetch users:', error)
        toast.error('Failed to fetch users. Please try again.')
        return []
      })

      setTasks(tasksData || [])
      setUsers(usersData || [])
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast.error('Failed to fetch data. Please try again.') // Added
      setTasks([])
      setUsers([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddTask = () => {
    setCurrentTask(null)
    setIsFormModalOpen(true)
  }

  const handleEditTask = (task) => {
    setCurrentTask(task)
    setIsFormModalOpen(true)
  }

  const handleViewTaskDetails = (task) => {
    setCurrentTask(task)
    setIsDetailsModalOpen(true)
  }

  const handleSubmitTask = async (taskData) => {
    try {
      let updatedTask

      if (taskData.id) {
        updatedTask = await taskService.updateTask(taskData.id, taskData)
        setTasks(
          tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task))
        )
        toast.success('Task updated successfully')
      } else {
        updatedTask = await taskService.createTask(taskData)
        setTasks([...tasks, updatedTask])
        toast.success('Task created successfully') 
      }

      setIsFormModalOpen(false)
    } catch (error) {
      console.error('Failed to save task:', error)
      toast.error('Failed to save task. Please try again.')
    }
  }

  const handleDeleteTask = async (taskId) => {
    try {
      await taskService.deleteTask(taskId)
      setTasks(tasks.filter((task) => task.id !== taskId))
      setIsDetailsModalOpen(false)
      toast.success('Task deleted successfully')
    } catch (error) {
      console.error('Failed to delete task:', error)
      toast.error('Failed to delete task. Please try again.')
    }
  }

  const handleDragEnd = async (result) => {
    const { destination, source, draggableId } = result

    if (!destination) return

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return
    }

    const taskId = draggableId
    const updatedTasks = [...tasks]
    const taskIndex = updatedTasks.findIndex((t) => String(t.id) === taskId)

    if (taskIndex === -1) return

    const statusMapping = {
      'to-do': 'pending',
      'in-progress': 'in_progress',
      completed: 'completed',
    }

    const serverStatus =
      statusMapping[destination.droppableId] || destination.droppableId

    updatedTasks[taskIndex] = {
      ...updatedTasks[taskIndex],
      status: destination.droppableId,
    }

    setTasks(updatedTasks)

    if (source.droppableId !== destination.droppableId) {
      try {
        await taskService.updateTaskStatus(taskId, serverStatus)
        toast.success('Task status updated successfully')
      } catch (error) {
        console.error('Failed to update task status:', error)
        toast.error('Failed to update task status. Please try again.') 
        fetchData()
      }
    }
  }

  const normalizeStatus = (status) => {
    if (!status) return 'pending'

    const statusMap = {
      pending: 'pending',
      todo: 'pending',
      'to do': 'pending',
      backlog: 'pending',
      in_progress: 'in_progress',
      'in progress': 'in_progress',
      review: 'in_progress',
      done: 'completed',
    }

    return statusMap[status.toLowerCase()] || status.toLowerCase()
  }

  const getTasksByStatus = () => {
    return statuses.reduce((acc, status) => {
      acc[status] = tasks.filter(
        (task) => normalizeStatus(task.status) === status
      )
      return acc
    }, {})
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loading size="lg" />
      </div>
    )
  }

  return (
    <KanbanThemeProvider>
      <div className="p-6">
        <KanbanBoard
          tasksByStatus={getTasksByStatus()}
          onDragEnd={handleDragEnd}
          onEditTask={handleEditTask}
          onAddTask={handleAddTask}
          onViewTaskDetails={handleViewTaskDetails}
          onDeleteTask={handleDeleteTask}
        />

        <Modal
          isOpen={isFormModalOpen}
          onClose={() => setIsFormModalOpen(false)}
          title={currentTask ? 'Edit Task' : 'Create New Task'}
          size="4xl"
        >
          <TaskForm
            task={currentTask}
            users={users}
            onSubmit={handleSubmitTask}
            onCancel={() => setIsFormModalOpen(false)}
          />
        </Modal>

        <Modal
          isOpen={isDetailsModalOpen}
          onClose={() => setIsDetailsModalOpen(false)}
          title="Task Details"
          size="lg"
        >
          {currentTask && (
            <TaskDetails
              task={currentTask}
              onEdit={handleEditTask}
              onDelete={handleDeleteTask}
              onClose={() => setIsDetailsModalOpen(false)}
            />
          )}
        </Modal>
      </div>
    </KanbanThemeProvider>
  )
}

export default Tasks
