import React, { useEffect } from 'react'

function NotificationToast({ notification, onClose }) {
  useEffect(() => {
    if (notification.autoClose !== false) {
      const timer = setTimeout(() => {
        onClose()
      }, notification.duration || 5000)

      return () => clearTimeout(timer)
    }
  }, [notification, onClose])

  const getIcon = () => {
    switch (notification.type) {
      case 'newOrder':
        return '🛒'
      case 'lowStock':
        return '⚠️'
      case 'completedOrder':
        return '✅'
      case 'cancelledOrder':
        return '❌'
      default:
        return 'ℹ️'
    }
  }

  const getBgColor = () => {
    switch (notification.type) {
      case 'newOrder':
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
      case 'lowStock':
        return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
      case 'completedOrder':
        return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
      case 'cancelledOrder':
        return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      default:
        return 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800'
    }
  }

  const getTextColor = () => {
    switch (notification.type) {
      case 'newOrder':
        return 'text-blue-800 dark:text-blue-200'
      case 'lowStock':
        return 'text-yellow-800 dark:text-yellow-200'
      case 'completedOrder':
        return 'text-green-800 dark:text-green-200'
      case 'cancelledOrder':
        return 'text-red-800 dark:text-red-200'
      default:
        return 'text-gray-800 dark:text-gray-200'
    }
  }

  return (
    <div
      className={`${getBgColor()} border rounded-lg shadow-lg p-4 mb-3 min-w-[300px] max-w-[400px] animate-slide-in-right`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1">
          <span className="text-2xl">{getIcon()}</span>
          <div className="flex-1">
            <h4 className={`font-semibold ${getTextColor()} mb-1`}>
              {notification.title}
            </h4>
            <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">
              {notification.message}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-text-secondary-light dark:text-text-secondary-dark hover:text-text-primary-light dark:hover:text-text-primary-dark ml-2"
        >
          ✕
        </button>
      </div>
    </div>
  )
}

export default NotificationToast

