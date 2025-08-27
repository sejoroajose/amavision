import React, { useState } from 'react'
import { Droppable } from '@hello-pangea/dnd'
import TaskCard from './TaskCard'

const TaskColumn = ({
  column,
  tasks,
  onAddTask,
  onEditTask,
  onViewDetails,
  onDelete,
  isMobile = false,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const totalTasks = tasks?.length || 0
  const completedTasks =
    tasks?.filter((task) => task.status?.toLowerCase() === 'completed')
      ?.length || 0

  const visibleLimit = isMobile ? 3 : 5
  const visibleTasks =
    column.id === 'completed' && !isCollapsed
      ? tasks.slice(0, visibleLimit)
      : tasks
  const hasHiddenTasks =
    column.id === 'completed' && tasks.length > visibleLimit && !isCollapsed

  const statusStyles = {
    'to-do': {
      bg: 'var(--status-info-bg)',
      accent: 'var(--status-info-text)',
      text: 'var(--text-primary)',
    },
    'in-progress': {
      bg: 'var(--status-warning-bg)',
      accent: 'var(--status-warning-text)',
      text: 'var(--text-primary)',
    },
    completed: {
      bg: 'var(--status-success-bg)',
      accent: 'var(--status-success-text)',
      text: 'var(--text-primary)',
    },
  }

  const columnColors = statusStyles[column.type] || statusStyles['to-do']

  return (
    <div
      className={`rounded-lg md:rounded-xl overflow-hidden flex flex-col border border-[var(--border-light)] shadow-md ${
        isMobile ? 'max-h-full' : 'max-h-[70vh] md:max-h-[80vh]'
      }`}
      style={{
        backgroundColor: columnColors.bg,
        height: isMobile ? 'auto' : '100%',
      }}
    >
      <div className="flex flex-col">
        <div
          className="h-1 md:h-2 w-full"
          style={{
            background: `linear-gradient(to right, ${columnColors.accent}, ${columnColors.bg})`,
          }}
        />
        <div
          className="p-2 md:p-3 flex justify-between items-center"
          style={{ backgroundColor: columnColors.bg }}
        >
          <div className="flex items-center">
            <div
              className="w-2 h-2 md:w-3 md:h-3 rounded-full mr-2"
              style={{ backgroundColor: columnColors.accent }}
            />
            <h3
              className="font-bold text-base md:text-lg"
              style={{ color: columnColors.text }}
            >
              {column.title}
            </h3>
            {totalTasks > 0 && (
              <span
                className="ml-2 text-xs py-0.5 px-1.5 md:py-1 md:px-2 rounded-full font-medium"
                style={{
                  backgroundColor: columnColors.accent,
                  color: 'var(--text-on-accent)',
                }}
              >
                {totalTasks}
              </span>
            )}
          </div>
          <div className="flex space-x-1">
            {/* Collapse/Expand Button */}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1 md:p-2 rounded-full hover:bg-[var(--table-row-hover)] transition-colors"
              style={{ color: columnColors.text }}
              title={isCollapsed ? 'Expand column' : 'Collapse column'}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 md:h-5 md:w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                {isCollapsed ? (
                  <path
                    fillRule="evenodd"
                    d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                ) : (
                  <path
                    fillRule="evenodd"
                    d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                )}
              </svg>
            </button>
            <button
              onClick={() => onAddTask && onAddTask(column.id)}
              className="p-1 md:p-2 rounded-full hover:bg-[var(--table-row-hover)] transition-colors"
              style={{ color: columnColors.text }}
              title="Add task"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 md:h-5 md:w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" />
              </svg>
            </button>
            <button
              className="p-1 md:p-2 rounded-full hover:bg-[var(--table-row-hover)] transition-colors"
              style={{ color: columnColors.text }}
              title="Column options"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 md:h-5 md:w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
          </div>
        </div>
        {totalTasks > 0 && completedTasks > 0 && (
          <div
            className="px-3 md:px-4 pb-2"
            style={{ backgroundColor: columnColors.bg }}
          >
            <div
              className="w-full h-1 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--border-light)' }}
            >
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${(completedTasks / totalTasks) * 100}%`,
                  backgroundColor: columnColors.accent,
                }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-xs" style={{ color: columnColors.text }}>
                {Math.round((completedTasks / totalTasks) * 100)}% complete
              </span>
              <span className="text-xs" style={{ color: columnColors.text }}>
                {completedTasks}/{totalTasks}
              </span>
            </div>
          </div>
        )}
      </div>
      {!isCollapsed ? (
        <Droppable droppableId={column.id}>
          {(provided, snapshot) => (
            <div
              className={`flex-grow overflow-y-auto px-2 pt-2 pb-1 rounded-b-lg transition-colors duration-200 ${
                isMobile ? 'max-h-full' : 'max-h-[calc(100vh-250px)]'
              }`}
              ref={provided.innerRef}
              {...provided.droppableProps}
              style={{
                backgroundColor: snapshot.isDraggingOver
                  ? 'var(--bg-tertiary)'
                  : columnColors.bg,
                minHeight: isMobile ? '120px' : '100px',
              }}
            >
              {visibleTasks && visibleTasks.length > 0 ? (
                <>
                  {visibleTasks.map((task, index) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      index={index}
                      onEdit={onEditTask}
                      onViewDetails={onViewDetails}
                      onDelete={onDelete}
                      isMobile={isMobile}
                    />
                  ))}
                  {hasHiddenTasks && (
                    <div
                      className="flex justify-center items-center p-2 mt-2 rounded-lg bg-[var(--bg-tertiary)] cursor-pointer hover:bg-[var(--table-row-hover)]"
                      onClick={() => setIsCollapsed(false)}
                      style={{ color: columnColors.text }}
                    >
                      <span className="text-xs md:text-sm font-medium">
                        {tasks.length - visibleLimit} more tasks...
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div
                  className="flex flex-col items-center justify-center py-3 md:py-4 px-2 md:px-3 mx-2 my-2 md:my-3 rounded-lg border border-dashed transition-all"
                  style={{
                    borderColor: snapshot.isDraggingOver
                      ? columnColors.accent
                      : 'var(--border-light)',
                    backgroundColor: snapshot.isDraggingOver
                      ? `${columnColors.bg}DD`
                      : 'var(--bg-tertiary)',
                    color: columnColors.text,
                    minHeight: isMobile ? '60px' : '80px',
                  }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 md:h-5 md:w-5 mb-1 opacity-70"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    style={{ color: columnColors.accent }}
                  >
                    <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
                  </svg>
                  <p className="text-xs md:text-sm text-center">
                    {snapshot.isDraggingOver ? 'Drop here' : 'No tasks'}
                  </p>
                  {!snapshot.isDraggingOver && (
                    <button
                      onClick={() => onAddTask && onAddTask(column.id)}
                      className="mt-2 px-2 py-1 text-xs rounded-full flex items-center transition-colors"
                      style={{
                        backgroundColor: `${columnColors.accent}20`,
                        color: columnColors.text,
                      }}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-3 w-3 md:h-4 md:w-4 mr-1"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" />
                      </svg>
                      Add task
                    </button>
                  )}
                </div>
              )}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      ) : (
        <div
          className="flex justify-center items-center p-3 md:p-4 cursor-pointer hover:bg-[var(--bg-tertiary)]"
          onClick={() => setIsCollapsed(false)}
          style={{ color: columnColors.text }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 md:h-5 md:w-5 mr-1 md:mr-2"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
          <span className="text-xs md:text-sm font-medium">
            {totalTasks} {totalTasks === 1 ? 'task' : 'tasks'} (click to expand)
          </span>
        </div>
      )}
    </div>
  )
}

export default TaskColumn
