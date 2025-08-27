import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import {
  Home,
  UserGroup,
  Calendar,
  Inbox,
  ClipboardCopy,
  Server,
  BookOpen,
  Briefcase,
  XCircle,
  Clock,
} from 'heroicons-react'
import { FaBars } from 'react-icons/fa'

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { theme } = useTheme()

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: <Home className="w-5 h-5" /> },
    {
      name: 'Attendance',
      path: '/attendance',
      icon: <Clock className="w-5 h-5" />,
    },
    {
      name: 'Tasks',
      path: '/tasks',
      icon: <ClipboardCopy className="w-5 h-5" />,
    },
    {
      name: 'Communication',
      path: '/communications',
      icon: <Inbox className="w-5 h-5" />,
    },
    {
      name: 'Calendar',
      path: '/calendar',
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      name: 'Company Drive',
      path: '/drive',
      icon: <Server className="w-5 h-5" />,
    },
    {
      name: 'Departments',
      path: '/departments',
      icon: <Briefcase className="w-5 h-5" />,
    },
    {
      name: 'User Management',
      path: '/users',
      icon: <UserGroup className="w-5 h-5" />,
    },
  ]

  const LinkItem = ({ item }) => (
    <NavLink
      to={item.path}
      className={({ isActive }) => `
        flex items-center px-4 py-2.5 rounded-md transition-all duration-200
        ${
          isActive
            ? 'active-nav-link border-l-4 border-[var(--text-on-accent)]'
            : 'nav-link hover:pl-5'
        }
      `}
      onClick={() => {
        if (window.innerWidth < 1024) {
          toggleSidebar()
        }
      }}
    >
      <span className="mr-3">{item.icon}</span>
      <span className="font-medium">{item.name}</span>
    </NavLink>
  )

  return (
    <>
      {/* Mobile backdrop - close sidebar when clicking outside */}
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black bg-opacity-50 lg:hidden"
          onClick={toggleSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static z-30 h-full w-64 overflow-y-auto sidebar theme-transition transform ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } transition-transform duration-300 ease-in-out`}
      >
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <img
              src="/logo.jpg"
              alt="Company Logo"
              className="h-12 w-auto rounded-md img-responsive"
              onError={(e) => (e.target.alt = 'ERP System')}
            />
          </div>
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-2 rounded-md btn-secondary focus:outline-none focus:ring-2 focus:ring-opacity-50"
            aria-label="Close sidebar"
          >
            <XCircle className="h-6 w-6" />
          </button>
        </div>

        <div className="px-3 py-4">
          <nav className="space-y-1 flex flex-col gap-2">
            {menuItems.map((item) => (
              <LinkItem key={item.path} item={item} />
            ))}
          </nav>
        </div>
      </aside>

      {/* Mobile menu button */}
      {/* <button
        className={`fixed bottom-4 right-4 z-30 lg:hidden p-3 rounded-full shadow-lg btn-secondary focus:outline-none focus:ring-2 focus:ring-opacity-50 ${
          isOpen ? 'hidden' : 'block'
        }`}
        onClick={toggleSidebar}
        aria-label="Open sidebar"
      >
        <FaBars className="h-6 w-6" />
      </button> */}
    </>
  )
}

export default Sidebar
