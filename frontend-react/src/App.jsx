import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import NotificationToast from './components/NotificationToast'
import Sidebar from './components/Sidebar'
import { useNotifications } from './hooks/useNotifications'
import DashboardPage from './pages/DashboardPage'
import ExpensesPage from './pages/ExpensesPage'
import LogoutPage from './pages/LogoutPage'
import OrdersPage from './pages/OrdersPage'
import ProductsPage from './pages/ProductsPage'
import ProfilePage from './pages/ProfilePage'
import ReportsPage from './pages/ReportsPage'
import SettingsPage from './pages/SettingsPage'
import StockPage from './pages/StockPage'

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [summary, setSummary] = useState(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState('')
  const [bestSellingProducts, setBestSellingProducts] = useState([])
  const [bestSellingProductsLoading, setBestSellingProductsLoading] = useState(false)
  const [bestSellingProductsError, setBestSellingProductsError] = useState('')
  
  const { notifications, showNotification, removeNotification, checkNotificationPreference } = useNotifications()
  const prevSummaryRef = useRef(null)
  const prevProductsRef = useRef([])

  const fetchSummary = useCallback(async () => {
    try {
      setSummaryLoading(true)
      setSummaryError('')

      const response = await fetch('/api/orders/summary')
      if (!response.ok) {
        throw new Error('Gagal mengambil ringkasan orders dari server')
      }

      const data = await response.json()
      
      // Check for new orders
      if (prevSummaryRef.current && checkNotificationPreference('newOrder')) {
        const prevTotal = prevSummaryRef.current.totalOrders || 0
        const newTotal = data.totalOrders || 0
        if (newTotal > prevTotal) {
          showNotification({
            type: 'newOrder',
            title: 'Pesanan Baru!',
            message: `Ada ${newTotal - prevTotal} pesanan baru masuk`,
            duration: 5000,
          })
        }
      }
      
      // Check for completed orders
      if (prevSummaryRef.current && checkNotificationPreference('completedOrder')) {
        const prevCompleted = prevSummaryRef.current.completedOrders || 0
        const newCompleted = data.completedOrders || 0
        if (newCompleted > prevCompleted) {
          showNotification({
            type: 'completedOrder',
            title: 'Pesanan Selesai',
            message: `${newCompleted - prevCompleted} pesanan telah selesai`,
            duration: 5000,
          })
        }
      }
      
      // Check for cancelled orders
      if (prevSummaryRef.current && checkNotificationPreference('cancelledOrder')) {
        const prevCancelled = prevSummaryRef.current.cancelledOrders || 0
        const newCancelled = data.cancelledOrders || 0
        if (newCancelled > prevCancelled) {
          showNotification({
            type: 'cancelledOrder',
            title: 'Pesanan Dibatalkan',
            message: `${newCancelled - prevCancelled} pesanan telah dibatalkan`,
            duration: 5000,
          })
        }
      }
      
      prevSummaryRef.current = data
      setSummary(data)
    } catch (err) {
      console.error(err)
      setSummaryError(err.message || 'Terjadi kesalahan saat memuat ringkasan orders')
    } finally {
      setSummaryLoading(false)
    }
  }, [setSummary, setSummaryLoading, setSummaryError])

  const fetchBestSellingProducts = useCallback(async () => {
    try {
      setBestSellingProductsLoading(true)
      setBestSellingProductsError('')

      const response = await fetch('/api/products/bestselling')
      if (!response.ok) {
        throw new Error('Gagal mengambil produk terlaris dari server')
      }

      const data = await response.json()
      
      // Check for low stock products
      if (checkNotificationPreference('lowStock') && Array.isArray(data)) {
        const lowStockProducts = data.filter(p => p.available_stock <= 5 && p.available_stock > 0)
        const prevLowStock = prevProductsRef.current.filter(p => p.available_stock <= 5 && p.available_stock > 0)
        
        // Check if there are new low stock products
        lowStockProducts.forEach(product => {
          const wasLowStock = prevLowStock.some(p => p.id === product.id)
          if (!wasLowStock && product.available_stock > 0) {
            showNotification({
              type: 'lowStock',
              title: 'Stok Menipis!',
              message: `Stok produk "${product.name}" menipis (tersisa ${product.available_stock})`,
              duration: 6000,
            })
          }
        })
      }
      
      prevProductsRef.current = data
      setBestSellingProducts(data)
    } catch (err) {
      console.error(err)
      setBestSellingProductsError(err.message || 'Terjadi kesalahan saat memuat produk terlaris')
    } finally {
      setBestSellingProductsLoading(false)
    }
  }, [setBestSellingProducts, setBestSellingProductsLoading, setBestSellingProductsError])

  useEffect(() => {
    fetchSummary()
    fetchBestSellingProducts()
  }, [fetchSummary, fetchBestSellingProducts])

  // Apply dark mode on initial load
  useEffect(() => {
    const saved = localStorage.getItem('darkMode')
    const isDarkMode = saved ? JSON.parse(saved) : false
    if (isDarkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [])

  const renderPage = () => {
    if (currentPage === 'profile') return <ProfilePage />
    if (currentPage === 'orders')
      return (
        <OrdersPage
          summary={summary}
          summaryLoading={summaryLoading}
          summaryError={summaryError}
          refetchSummary={fetchSummary}
        />
      )
    if (currentPage === 'products') return <ProductsPage />
    if (currentPage === 'stock') return <StockPage />
    if (currentPage === 'expenses') return <ExpensesPage />
    if (currentPage === 'reports')
      return <ReportsPage summary={summary} loading={summaryLoading} error={summaryError} />
    if (currentPage === 'settings') return <SettingsPage />
    if (currentPage === 'logout') return <LogoutPage />
    return (
      <DashboardPage
        summary={summary}
        loading={summaryLoading}
        error={summaryError}
        bestSellingProducts={bestSellingProducts}
        bestSellingProductsLoading={bestSellingProductsLoading}
        bestSellingProductsError={bestSellingProductsError}
      />
    )
  }

  return (
    <div className="font-display bg-background-light dark:bg-background-dark">
      <div className="relative flex min-h-screen w-full">
        <Sidebar
          currentPage={currentPage}
          onChangePage={setCurrentPage}
          pendingOrdersCount={summary?.pendingOrders || 0}
        />
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto">{renderPage()}</main>
        
        {/* Notification Container */}
        <div className="fixed top-4 right-4 z-50 flex flex-col items-end">
          {notifications.map((notification) => (
            <NotificationToast
              key={notification.id}
              notification={notification}
              onClose={() => removeNotification(notification.id)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default App
