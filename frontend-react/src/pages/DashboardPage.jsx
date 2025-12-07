import React from 'react'

function DashboardPage({ summary, loading, error, bestSellingProducts, bestSellingProductsLoading, bestSellingProductsError }) {
  const totalOrders = summary?.totalOrders || 0
  const completedOrders = summary?.completedOrders || 0
  const pendingOrders = summary?.pendingOrders || 0
  const cancelledOrders = summary?.cancelledOrders || 0
  const revenue = summary?.revenue || 0
  const dailyRevenue = summary?.dailyRevenue || 0
  const monthlyRevenue = summary?.monthlyRevenue || 0

  const revenueDisplay = revenue
    ? revenue.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
    : 'Rp 0'
  const dailyRevenueDisplay = dailyRevenue
    ? dailyRevenue.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
    : 'Rp 0'
  const monthlyRevenueDisplay = monthlyRevenue
    ? monthlyRevenue.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
    : 'Rp 0'

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2">
        <div>
          <h1 className="text-3xl font-bold text-text-primary-light dark:text-text-primary-dark">
            Welcome back, Admin 👋
          </h1>
          <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark mt-1">
            Ringkasan performa toko Bydeflowers hari ini.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs md:text-sm text-text-secondary-light dark:text-text-secondary-dark">
          <span className="px-3 py-1 rounded-full bg-pink-primary/10 text-pink-primary font-medium">
            Snapshot Bulan Januari 2025
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-container-dark rounded-xl shadow border border-pink-primary/20">
          <p className="text-xs font-medium text-text-secondary-light uppercase tracking-wide">
            Orders Today
          </p>
          <h2 className="text-2xl font-bold mt-2">{totalOrders}</h2>
          <p className="text-xs text-text-secondary-light mt-1">
            {loading ? 'Memuat data...' : 'Ringkasan berdasarkan semua pesanan.'}
          </p>
        </div>
        <div className="p-4 bg-white dark:bg-container-dark rounded-xl shadow">
          <p className="text-xs font-medium text-text-secondary-light uppercase tracking-wide">
            This Week
          </p>
          <h2 className="text-2xl font-bold mt-2">{completedOrders}</h2>
          <p className="text-xs text-text-secondary-light mt-1">Total completed orders.</p>
        </div>
        <div className="p-4 bg-white dark:bg-container-dark rounded-xl shadow">
          <p className="text-xs font-medium text-text-secondary-light uppercase tracking-wide">
            This Month Revenue
          </p>
          <h2 className="text-2xl font-bold mt-2">{revenueDisplay}</h2>
          <p className="text-xs text-text-secondary-light mt-1">Total revenue dari completed orders.</p>
        </div>
        <div className="p-4 bg-white dark:bg-container-dark rounded-xl shadow">
          <p className="text-xs font-medium text-text-secondary-light uppercase tracking-wide">
            Active Products
          </p>
          <h2 className="text-2xl font-bold mt-2">{summary?.activeProducts || 0}</h2>
          <p className="text-xs text-text-secondary-light mt-1">{summary?.lowStockProducts || 0} stok menipis</p>
        </div>
      </div>
      {pendingOrders > 0 && (
        <div className="flex items-center gap-2 text-xs md:text-sm text-yellow-700 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3">
          <span className="material-symbols-outlined text-base md:text-lg">warning</span>
          <p>
            Ada{' '}
            <span className="font-semibold">{pendingOrders} pending orders</span> yang perlu segera di-review dan
            di-complete agar tidak menumpuk.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 bg-white dark:bg-container-dark rounded-xl shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-text-primary-light dark:text-text-primary-dark">
                Produk Terlaris
              </h2>
              <p className="text-xs text-text-secondary-light dark:text-text-secondary-dark">
                Berdasarkan jumlah pesanan minggu ini.
              </p>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-background-light dark:bg-background-dark text-text-secondary-light">
              Top 3
            </span>
          </div>

          {bestSellingProductsLoading ? (
            <div className="text-xs md:text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
              Memuat produk terlaris...
            </div>
          ) : bestSellingProductsError ? (
            <div className="text-xs md:text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              Error memuat produk terlaris: {bestSellingProductsError}
            </div>
          ) : bestSellingProducts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {bestSellingProducts.map((product) => (
                <div key={product.id} className="bg-background-light dark:bg-background-dark rounded-xl p-4 flex flex-col">
                  <img
                    src={product.imageUrl || "https://via.placeholder.com/150"}
                    className="rounded-lg mb-3 h-32 object-cover"
                    alt={product.name}
                  />
                  <h3 className="font-semibold text-text-primary-light dark:text-text-primary-dark">
                    {product.name}
                  </h3>
                  <p className="text-xs text-text-secondary-light">{product.order_count} pesanan minggu ini</p>
                  <p className="text-sm font-bold text-pink-primary mt-1">
                    {product.price.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs md:text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
              Tidak ada produk terlaris untuk ditampilkan.
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-container-dark rounded-xl shadow p-5 space-y-4">
          <h2 className="text-lg font-semibold text-text-primary-light dark:text-text-primary-dark">
            Ringkasan Singkat
          </h2>
          <ul className="space-y-2 text-sm text-text-secondary-light dark:text-text-secondary-dark">
            <li>
              <span className="inline-block w-3 h-3 rounded-full bg-green-400 mr-2"></span>
              {completedOrders} pesanan sudah selesai.
            </li>
            <li>
              <span className="inline-block w-3 h-3 rounded-full bg-yellow-400 mr-2"></span>
              {pendingOrders} pesanan masih menunggu diproses.
            </li>
            <li>
              <span className="inline-block w-3 h-3 rounded-full bg-red-400 mr-2"></span>
              {cancelledOrders} pesanan dibatalkan oleh pelanggan.
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
