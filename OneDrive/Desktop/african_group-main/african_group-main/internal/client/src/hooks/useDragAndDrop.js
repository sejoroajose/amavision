import { useState } from 'react'

const useDragAndDrop = (initialColumns) => {
  const [columns, setColumns] = useState(initialColumns)

  const onDragStart = (e, taskId, sourceColumnId) => {
    e.dataTransfer.setData('taskId', taskId)
    e.dataTransfer.setData('sourceColumnId', sourceColumnId)
  }

  const onDragOver = (e) => {
    e.preventDefault()
  }

  const onDrop = (e, targetColumnId) => {
    const taskId = e.dataTransfer.getData('taskId')
    const sourceColumnId = e.dataTransfer.getData('sourceColumnId')

    if (sourceColumnId === targetColumnId) return

    setColumns((prevColumns) => {
      const newColumns = { ...prevColumns }

      const taskToMove = prevColumns[sourceColumnId].tasks.find(
        (task) => task.id === taskId
      )

      if (!taskToMove) return prevColumns

      newColumns[sourceColumnId] = {
        ...prevColumns[sourceColumnId],
        tasks: prevColumns[sourceColumnId].tasks.filter(
          (task) => task.id !== taskId
        ),
      }

      newColumns[targetColumnId] = {
        ...prevColumns[targetColumnId],
        tasks: [
          ...prevColumns[targetColumnId].tasks,
          { ...taskToMove, status: targetColumnId },
        ],
      }

      return newColumns
    })
  }

  return {
    columns,
    setColumns,
    handlers: {
      onDragStart,
      onDragOver,
      onDrop,
    },
  }
}

export default useDragAndDrop
