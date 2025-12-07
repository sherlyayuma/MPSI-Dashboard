import React, { useEffect, useState } from 'react'

function ReportsPage({ summary, loading, error }) {
  const [expenses, setExpenses] = useState([])
  const [orders, setOrders] = useState([])
  const [expensesLoading, setExpensesLoading] = useState(false)
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [expensesError, setExpensesError] = useState('')
  const [ordersError, setOrdersError] = useState('')

  const revenue = summary?.revenue || 0
  const totalOrders = summary?.totalOrders || 0

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        setExpensesLoading(true)
        setExpensesError('')
        const response = await fetch('/api/expenses')
        if (!response.ok) {
          throw new Error('Gagal mengambil data expenses dari server')
        }
        const data = await response.json()
        setExpenses(Array.isArray(data) ? data : [])
      } catch (err) {
        console.error(err)
        setExpensesError(err.message || 'Terjadi kesalahan saat memuat expenses')
      } finally {
        setExpensesLoading(false)
      }
    }

    const fetchOrders = async () => {
      try {
        setOrdersLoading(true)
        setOrdersError('')
        const response = await fetch('/api/orders')
        if (!response.ok) {
          throw new Error('Gagal mengambil data orders dari server')
        }
        const data = await response.json()
        setOrders(Array.isArray(data) ? data : [])
      } catch (err) {
        console.error(err)
        setOrdersError(err.message || 'Terjadi kesalahan saat memuat orders')
      } finally {
        setOrdersLoading(false)
      }
    }

    fetchExpenses()
    fetchOrders()
  }, [])

  const totalExpenses = expenses.reduce((sum, expense) => sum + (expense.amount || 0), 0)
  const profit = revenue - totalExpenses

  const revenueDisplay = revenue
    ? revenue.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
    : 'Rp 0'

  const expensesDisplay = totalExpenses
    ? totalExpenses.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
    : 'Rp 0'

  const profitDisplay = profit
    ? profit.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
    : 'Rp 0'


  // Pie chart data
  const totalRevenue = revenue
  const totalExpensesValue = totalExpenses
  const totalValue = totalRevenue + totalExpensesValue

  // Pie chart dimensions
  const chartSize = 400
  const centerX = chartSize / 2
  const centerY = chartSize / 2
  const radius = 150

  // Calculate angles for pie chart
  const revenueAngle = (totalRevenue / totalValue) * 360
  const expensesAngle = (totalExpensesValue / totalValue) * 360

  // Helper function to create arc path
  const createArcPath = (startAngle, endAngle) => {
    const start = (startAngle * Math.PI) / 180
    const end = (endAngle * Math.PI) / 180
    const x1 = centerX + radius * Math.cos(start)
    const y1 = centerY + radius * Math.sin(start)
    const x2 = centerX + radius * Math.cos(end)
    const y2 = centerY + radius * Math.sin(end)
    const largeArc = endAngle - startAngle > 180 ? 1 : 0

    return `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`
  }

  // Calculate label positions
  const getLabelPosition = (angle) => {
    const midAngle = (angle * Math.PI) / 180
    const labelRadius = radius * 0.7
    return {
      x: centerX + labelRadius * Math.cos(midAngle),
      y: centerY + labelRadius * Math.sin(midAngle),
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-text-primary-light dark:text-text-primary-dark mb-6">
        Reports
      </h1>

      {(loading || expensesLoading || ordersLoading) && (
        <div className="mb-4 text-xs md:text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
          Memuat laporan dari server...
        </div>
      )}

      {(error || expensesError || ordersError) && (
        <div className="mb-4 text-xs md:text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error || expensesError || ordersError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="p-5 bg-container-light dark:bg-container-dark border border-border-light dark:border-border-dark rounded-xl shadow-sm">
          <p className="text-sm text-text-secondary-light">Total Revenue</p>
          <h2 className="text-2xl font-bold mt-2 text-green-600">{revenueDisplay}</h2>
        </div>
        <div className="p-5 bg-container-light dark:bg-container-dark border border-border-light dark:border-border-dark rounded-xl shadow-sm">
          <p className="text-sm text-text-secondary-light">Total Expenses</p>
          <h2 className="text-2xl font-bold mt-2 text-red-600">{expensesDisplay}</h2>
        </div>
        <div className="p-5 bg-container-light dark:bg-container-dark border border-border-light dark:border-border-dark rounded-xl shadow-sm">
          <p className="text-sm text-text-secondary-light">Laba Bersih</p>
          <h2 className={`text-2xl font-bold mt-2 ${profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {profitDisplay}
          </h2>
        </div>
      </div>

      <div className="bg-container-light dark:bg-container-dark border border-border-light dark:border-border-dark rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-6 text-text-primary-light dark:text-text-primary-dark">
          Grafik Revenue & Expenses
        </h2>
        
        {totalValue > 0 ? (
          <div className="flex flex-col md:flex-row items-center justify-center gap-8">
            <div className="relative">
              <svg 
                width={chartSize} 
                height={chartSize} 
                className="mx-auto"
                viewBox={`0 0 ${chartSize} ${chartSize}`}
              >
                {/* Revenue slice */}
                {totalRevenue > 0 && (
                  <path
                    d={createArcPath(-90, -90 + revenueAngle)}
                    fill="#10b981"
                    className="drop-shadow-lg hover:opacity-90 transition-opacity cursor-pointer"
                    stroke="#fff"
                    strokeWidth="2"
                  />
                )}

                {/* Expenses slice */}
                {totalExpensesValue > 0 && (
                  <path
                    d={createArcPath(-90 + revenueAngle, -90 + revenueAngle + expensesAngle)}
                    fill="#ef4444"
                    className="drop-shadow-lg hover:opacity-90 transition-opacity cursor-pointer"
                    stroke="#fff"
                    strokeWidth="2"
                  />
                )}

                {/* Revenue label */}
                {totalRevenue > 0 && (
                  <g>
                    <text
                      x={getLabelPosition(revenueAngle / 2).x}
                      y={getLabelPosition(revenueAngle / 2).y}
                      textAnchor="middle"
                      className="text-sm font-semibold fill-white"
                      dominantBaseline="middle"
                    >
                      Revenue
                    </text>
                    <text
                      x={getLabelPosition(revenueAngle / 2).x}
                      y={getLabelPosition(revenueAngle / 2).y + 18}
                      textAnchor="middle"
                      className="text-xs fill-white opacity-90"
                      dominantBaseline="middle"
                    >
                      {((totalRevenue / totalValue) * 100).toFixed(1)}%
                    </text>
                  </g>
                )}

                {/* Expenses label */}
                {totalExpensesValue > 0 && (
                  <g>
                    <text
                      x={getLabelPosition(revenueAngle + expensesAngle / 2).x}
                      y={getLabelPosition(revenueAngle + expensesAngle / 2).y}
                      textAnchor="middle"
                      className="text-sm font-semibold fill-white"
                      dominantBaseline="middle"
                    >
                      Expenses
                    </text>
                    <text
                      x={getLabelPosition(revenueAngle + expensesAngle / 2).x}
                      y={getLabelPosition(revenueAngle + expensesAngle / 2).y + 18}
                      textAnchor="middle"
                      className="text-xs fill-white opacity-90"
                      dominantBaseline="middle"
                    >
                      {((totalExpensesValue / totalValue) * 100).toFixed(1)}%
                    </text>
                  </g>
                )}
              </svg>
            </div>

            {/* Statistics */}
            <div className="space-y-4">
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                  <div>
                    <p className="text-sm font-medium text-text-secondary-light dark:text-text-secondary-dark">
                      Revenue
                    </p>
                    <p className="text-lg font-bold text-green-600 dark:text-green-400">
                      {revenueDisplay}
                    </p>
                    <p className="text-xs text-text-secondary-light dark:text-text-secondary-dark mt-1">
                      {((totalRevenue / totalValue) * 100).toFixed(1)}% dari total
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                  <div>
                    <p className="text-sm font-medium text-text-secondary-light dark:text-text-secondary-dark">
                      Expenses
                    </p>
                    <p className="text-lg font-bold text-red-600 dark:text-red-400">
                      {expensesDisplay}
                    </p>
                    <p className="text-xs text-text-secondary-light dark:text-text-secondary-dark mt-1">
                      {((totalExpensesValue / totalValue) * 100).toFixed(1)}% dari total
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-text-secondary-light dark:text-text-secondary-dark">
            Tidak ada data untuk ditampilkan
          </div>
        )}

      </div>
    </div>
  )
}

export default ReportsPage
