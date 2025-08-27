import React, { createContext, useState, useContext, useEffect } from 'react'

const KanbanThemeContext = createContext()

export const useKanbanTheme = () => useContext(KanbanThemeContext)

export const KanbanThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark')

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light')
  }

  // Theme configurations for Kanban
  const themeConfig = {
    light: {
      primary: '#c9ada7', // Red
      secondary: '#65A30D', // Green
      accent: '#111827', // Black
      background: '#FFFFFF', // White
      cardBg: '#F9FAFB',
      border: '#E5E7EB',
      text: {
        primary: '#111827',
        secondary: '#374151',
        muted: '#6B7280',
      },
      column: {
        todo: {
          bg: '#d6ccc2',
          accent: '#d5bdaf',
          text: '#99582a',
        },
        inProgress: {
          bg: '#F1F5F9', // Light slate/neutral
          accent: '#334155', // Darker slate
          text: '#1E293B',
        },
        completed: {
          bg: '#F0FDF4', // Light green tint
          accent: '#65A30D', // Green
          text: '#3F6212',
        },
      },
    },
    dark: {
      primary: '#f5ebe0', // Brighter red for dark mode
      secondary: '#84CC16', // Brighter green for dark mode
      accent: '#F9FAFB', // Almost white
      background: '#111827', // Dark background
      cardBg: '#1F2937',
      border: '#374151',
      text: {
        primary: '#F9FAFB',
        secondary: '#E5E7EB',
        muted: '#9CA3AF',
      },
      column: {
        todo: {
          bg: '#6c584c', // Darker red
          accent: '#f2e9e4',
          text: '#FECACA',
        },
        inProgress: {
          bg: '#1E293B', // Dark slate
          accent: '#94A3B8', // Light slate
          text: '#E2E8F0',
        },
        completed: {
          bg: '#14532D', // Darker green
          accent: '#84CC16', // Bright green
          text: '#DCFCE7',
        },
      },
    },
  }

  const value = {
    theme,
    themeConfig,
    isDarkMode: theme === 'dark',
    toggleTheme,
  }

  return (
    <KanbanThemeContext.Provider value={value}>
      {children}
    </KanbanThemeContext.Provider>
  )
}
