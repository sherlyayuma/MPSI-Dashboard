import React, { useEffect, useState } from 'react'

function SettingsPage() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode')
    return saved ? JSON.parse(saved) : false
  })

  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('notificationSettings')
    return saved ? JSON.parse(saved) : {
      newOrders: true,
      lowStock: true,
      completedOrders: false,
      cancelledOrders: false,
    }
  })

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('darkMode', JSON.stringify(isDarkMode))
  }, [isDarkMode])

  const handleNotificationToggle = (key) => {
    setNotifications(prev => {
      const updated = { ...prev, [key]: !prev[key] }
      localStorage.setItem('notificationSettings', JSON.stringify(updated))
      return updated
    })
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-text-primary-light dark:text-text-primary-dark">
        Settings
      </h1>

      <div className="bg-container-light dark:bg-container-dark rounded-xl shadow p-6 space-y-8">
        {/* Tampilan Section */}
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-text-primary-light dark:text-text-primary-dark">
              Tampilan
            </h2>
            <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark mt-1">
              Pengaturan tema aplikasi, mode terang/gelap mengikuti Tailwind config.
            </p>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-background-light dark:bg-background-dark rounded-lg border border-border-light dark:border-border-dark">
            <div>
              <p className="font-medium text-text-primary-light dark:text-text-primary-dark">
                Mode Gelap
              </p>
              <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">
                Aktifkan tema gelap untuk aplikasi
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isDarkMode}
                onChange={(e) => setIsDarkMode(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-pink-300 dark:peer-focus:ring-pink-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-pink-600"></div>
            </label>
          </div>
        </div>

        {/* Notifikasi Section */}
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-text-primary-light dark:text-text-primary-dark">
              Notifikasi
            </h2>
            <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark mt-1">
              Kelola notifikasi untuk berbagai jenis peristiwa di aplikasi.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-background-light dark:bg-background-dark rounded-lg border border-border-light dark:border-border-dark">
              <div>
                <p className="font-medium text-text-primary-light dark:text-text-primary-dark">
                  Pesanan Baru
                </p>
                <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">
                  Dapatkan notifikasi ketika ada pesanan baru masuk
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.newOrders}
                  onChange={() => handleNotificationToggle('newOrders')}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-pink-300 dark:peer-focus:ring-pink-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-pink-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-4 bg-background-light dark:bg-background-dark rounded-lg border border-border-light dark:border-border-dark">
              <div>
                <p className="font-medium text-text-primary-light dark:text-text-primary-dark">
                  Stok Menipis
                </p>
                <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">
                  Dapatkan notifikasi ketika stok produk menipis
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.lowStock}
                  onChange={() => handleNotificationToggle('lowStock')}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-pink-300 dark:peer-focus:ring-pink-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-pink-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-4 bg-background-light dark:bg-background-dark rounded-lg border border-border-light dark:border-border-dark">
              <div>
                <p className="font-medium text-text-primary-light dark:text-text-primary-dark">
                  Pesanan Selesai
                </p>
                <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">
                  Dapatkan notifikasi ketika pesanan selesai
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.completedOrders}
                  onChange={() => handleNotificationToggle('completedOrders')}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-pink-300 dark:peer-focus:ring-pink-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-pink-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-4 bg-background-light dark:bg-background-dark rounded-lg border border-border-light dark:border-border-dark">
              <div>
                <p className="font-medium text-text-primary-light dark:text-text-primary-dark">
                  Pesanan Dibatalkan
                </p>
                <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">
                  Dapatkan notifikasi ketika pesanan dibatalkan
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.cancelledOrders}
                  onChange={() => handleNotificationToggle('cancelledOrders')}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-pink-300 dark:peer-focus:ring-pink-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-pink-600"></div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SettingsPage
