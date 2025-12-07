import { useCallback, useState } from 'react'

export function useNotifications() {
  const [notifications, setNotifications] = useState([])

  const showNotification = useCallback((notification) => {
    const id = Date.now() + Math.random()
    const newNotification = {
      id,
      ...notification,
    }
    setNotifications((prev) => [...prev, newNotification])
    return id
  }, [])

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }, [])

  const checkNotificationPreference = useCallback((type) => {
    const saved = localStorage.getItem('notificationSettings')
    if (!saved) return true // Default to enabled

    const settings = JSON.parse(saved)
    switch (type) {
      case 'newOrder':
        return settings.newOrders !== false
      case 'lowStock':
        return settings.lowStock !== false
      case 'completedOrder':
        return settings.completedOrders === true
      case 'cancelledOrder':
        return settings.cancelledOrders === true
      default:
        return true
    }
  }, [])

  return {
    notifications,
    showNotification,
    removeNotification,
    checkNotificationPreference,
  }
}

