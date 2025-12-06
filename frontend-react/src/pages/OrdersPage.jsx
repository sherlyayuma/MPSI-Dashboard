import React, { useCallback, useEffect, useState } from 'react'

function OrdersPage({ fetchSummary }) {
  const [filterStatus, setFilterStatus] = useState('all')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [currentOrder, setCurrentOrder] = useState(null) // For edit mode

  const [productsList, setProductsList] = useState([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [productsError, setProductsError] = useState('')

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/orders')
      if (!response.ok) {
        throw new Error('Gagal mengambil data orders dari server')
      }

      const data = await response.json()

      const mapped = Array.isArray(data)
        ? data.map((order) => {
            const rawTotal =
              typeof order.total_amount === 'number'
                ? order.total_amount
                : Number(order.total_amount ?? 0)

            return {
              id: order.id,
              customer: order.customer_name ?? order.customer ?? 'Unknown',
              product: order.product_name ?? order.product ?? '-',
              status: order.status ?? 'pending',
              total:
                rawTotal && !Number.isNaN(rawTotal)
                  ? rawTotal.toLocaleString('id-ID', {
                      style: 'currency',
                      currency: 'IDR',
                      maximumFractionDigits: 0,
                    })
                  : order.total ?? 'Rp 0',
            }
          })
        : []

      setOrders(mapped)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat memuat orders')
    } finally {
      setLoading(false)
    }
  }, [setLoading, setError, setOrders])

  // Fetch products for dropdown
  const fetchProductsList = useCallback(async () => {
    try {
      setProductsLoading(true)
      setProductsError('')

      const response = await fetch('/api/products')
      if (!response.ok) {
        throw new Error('Gagal mengambil data produk dari server')
      }

      const data = await response.json()
      setProductsList(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
      setProductsError(err.message || 'Terjadi kesalahan saat memuat daftar produk')
    } finally {
      setProductsLoading(false)
    }
  }, [setProductsList, setProductsLoading, setProductsError])

  useEffect(() => {
    fetchOrders()
    fetchProductsList()
  }, [fetchOrders, fetchProductsList])

  const handleFilterClick = (status) => {
    setFilterStatus(status)
  }

  const handleUpdateOrderStatus = async (id, newStatus) => {
    try {
      const target = orders.find((o) => o.id === id)
      if (!target || target.status === newStatus) return // No change needed

      setOrders((prev) =>
        prev.map((order) => (order.id === id ? { ...order, status: newStatus } : order)),
      )

      const response = await fetch(`/api/orders/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) {
        throw new Error('Gagal mengupdate status order di server')
      }
      fetchSummary()
      // If backend update is successful, no need to revert frontend state
    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat mengupdate order')
      // Revert frontend state if backend update fails
      setOrders((prev) =>
        prev.map((order) => (order.id === id ? { ...order, status: target.status } : order)),
      )
    }
  }

  const handleAddOrder = async () => {
    setCurrentOrder(null)
    setIsModalOpen(true)
  }

  const handleEditOrder = (order) => {
    setCurrentOrder(order)
    setIsModalOpen(true)
  }

  const handleSubmitOrder = async (orderData, isEditMode) => {
    try {
      setError('')
      const method = isEditMode ? 'PATCH' : 'POST'
      const url = isEditMode ? `/api/orders/${orderData.id}` : '/api/orders'

      // Decrement stock for the ordered product
      if (!isEditMode && orderData.product_name) {
        const product = productsList.find(p => p.name === orderData.product_name)
        if (product && product.stock > 0) {
          await fetch(`/api/products/${product.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stock: product.stock - 1 }),
          })
          // Optimistically update stock in frontend as well
          setProductsList(prev => prev.map(p => p.id === product.id ? { ...p, stock: p.stock - 1 } : p))
        } else if (product && product.stock <= 0) {
          window.alert(`Stok untuk produk ${product.name} habis. Pesanan tidak dapat ditambahkan.`);
          return; // Stop order creation if out of stock
        }
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      })

      if (!response.ok) {
        throw new Error(`Gagal ${isEditMode ? 'mengupdate' : 'menambah'} order`)
      }

      const resultOrder = await response.json()
      setOrders((prev) =>
        isEditMode
          ? prev.map((o) => (o.id === resultOrder.id ? resultOrder : o))
          : [resultOrder, ...prev],
      )
      window.alert(
        `Pesanan untuk '${resultOrder.customer_name}' berhasil ${isEditMode ? 'diperbarui' : 'ditambahkan'}!`,
      )
      setIsModalOpen(false)
      fetchOrders() // Refresh the orders list
      fetchSummary() // Refresh the summary
    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat memproses order')
    }
  }

  const OrderFormModal = ({ isOpen, onClose, onSubmit, order, productsList, productsLoading, productsError }) => {
    const [customerName, setCustomerName] = useState(order?.customer || '')
    const [productName, setProductName] = useState(order?.product || '')
    const [status, setStatus] = useState(order?.status || 'pending')
    const [totalAmount, setTotalAmount] = useState(order?.total?.replace(/[Rp.,\s]/g, '') || '0')

    const ORDER_STATUSES = ['pending', 'completed', 'cancelled']

    if (!isOpen) return null

    const isEditMode = !!order

    const handleSubmit = (e) => {
      e.preventDefault()
      if (!customerName || !productName || !status || Number(totalAmount) <= 0) {
        window.alert('Harap isi semua bidang yang diperlukan dan pastikan jumlahnya positif.')
        return
      }
      onSubmit({
        ...order,
        customer_name: customerName,
        product_name: productName,
        status,
        total_amount: Number(totalAmount),
      }, isEditMode)
    }

    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full" onClick={onClose}>
        <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">{isEditMode ? 'Edit Order' : 'Tambah Order'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Nama Customer</label>
              <input
                type="text"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Produk</label>
              {productsLoading ? (
                <p>Memuat produk...</p>
              ) : productsError ? (
                <p className="text-red-500">Error memuat produk: {productsError}</p>
              ) : (
                <select
                  value={productName}
                  onChange={e => setProductName(e.target.value)}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                  required
                >
                  <option value="">Pilih Produk</option>
                  {productsList.map(product => (
                    <option key={product.id} value={product.name}>
                      {product.name} (Stok: {product.stock})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                required
              >
                {ORDER_STATUSES.map(s => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Total</label>
              <input
                type="number"
                value={totalAmount}
                onChange={e => setTotalAmount(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                required
                min="0"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-pink-500 text-white rounded-md hover:bg-pink-600"
              >
                {isEditMode ? 'Simpan Perubahan' : 'Tambah Order'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  const totalOrders = orders.length
  const completedCount = orders.filter((o) => o.status === 'completed').length
  const pendingCount = orders.filter((o) => o.status === 'pending').length
  const cancelledCount = orders.filter((o) => o.status === 'cancelled').length

  const filteredOrders = orders.filter((order) => {
    if (filterStatus === 'all') return true
    return order.status === filterStatus
  })

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-[2fr,3fr] gap-6 items-stretch">
        <div className="relative overflow-hidden rounded-2xl shadow bg-gradient-to-br from-pink-400 to-pink-600 text-white p-6 flex flex-col justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-1">Orders Overview</h1>
            <p className="text-sm text-pink-50">
              Pantau pesanan masuk, status, dan pendapatan langsung dari satu tempat.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Total Orders</p>
            <h2 className="text-2xl font-bold mt-1">{orders.length}</h2>
          </div>
          <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Completed</p>
            <h2 className="text-2xl font-bold mt-1 text-green-600">{orders.filter((o) => o.status === 'completed').length}</h2>
          </div>
          <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Pending</p>
            <h2 className="text-2xl font-bold mt-1 text-yellow-500">{orders.filter((o) => o.status === 'pending').length}</h2>
          </div>
          <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Cancelled</p>
            <h2 className="text-2xl font-bold mt-1 text-red-500">{orders.filter((o) => o.status === 'cancelled').length}</h2>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        {loading && (
          <div className="text-xs md:text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            Memuat data orders dari server...
          </div>
        )}

        {error && (
          <div className="text-xs md:text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {orders.filter((o) => o.status === 'pending').length > 0 && (
          <div className="flex items-start justify-between gap-3 text-xs md:text-sm text-gray-700 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
            <p>
              Saat ini terdapat{' '}
              <span className="font-semibold">{orders.filter((o) => o.status === 'pending').length} pending orders</span>. Cek daftar di bawah dan tandai
              pesanan yang sudah selesai supaya statusnya tidak pending terus.
            </p>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold">Latest Orders</h3>
            <p className="text-xs text-gray-500">{orders.length} pesanan terbaru ditampilkan di sini.</p>
          </div>
          <button
            type="button"
            onClick={handleAddOrder}
            className="px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-lg"
          >
            Add Order
          </button>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleFilterClick('all')}
              className={`px-3 py-1 rounded-full border  ${
                filterStatus === 'all'
                  ? 'border-pink-primary/40 text-pink-primary bg-pink-primary/5'
                  : 'border-gray-200 text-gray-600'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => handleFilterClick('completed')}
              className={`px-3 py-1 rounded-full border  ${
                filterStatus === 'completed'
                  ? 'border-pink-primary/40 text-pink-primary bg-pink-primary/5'
                  : 'border-gray-200 text-gray-600'
              }`}
            >
              Completed
            </button>
            <button
              type="button"
              onClick={() => handleFilterClick('pending')}
              className={`px-3 py-1 rounded-full border  ${
                filterStatus === 'pending'
                  ? 'border-pink-primary/40 text-pink-primary bg-pink-primary/5'
                  : 'border-gray-200 text-gray-600'
              }`}
            >
              Pending
            </button>
            <button
              type="button"
              onClick={() => handleFilterClick('cancelled')}
              className={`px-3 py-1 rounded-full border  ${
                filterStatus === 'cancelled'
                  ? 'border-pink-primary/40 text-pink-primary bg-pink-primary/5'
                  : 'border-gray-200 text-gray-600'
              }`}
            >
              Cancelled
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredOrders.map((order) => {
                const isCompleted = order.status === 'completed'
                const isPending = order.status === 'pending'
                const statusClass = isCompleted
                  ? 'bg-green-50 text-green-600'
                  : isPending
                    ? 'bg-yellow-50 text-yellow-600'
                    : 'bg-gray-100 text-gray-600'

                return (
                  <tr key={order.id} className="border-b last:border-0">
                    <td className="py-3 px-3">{order.customer}</td>
                    <td className="px-3">{order.product}</td>
                    <td className="px-3">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusClass}`}
                      >
                        {order.status === 'cancelled'
                          ? 'Cancelled'
                          : order.status === 'pending'
                            ? 'Pending'
                            : 'Completed'}
                      </span>
                    </td>
                    <td className="px-3 font-medium">{order.total}</td>
                    <td className="px-3 text-right">
                      <div className="flex flex-wrap gap-1 justify-end">
                        {order.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, 'completed')}
                            className="text-xs px-3 py-1 rounded-full bg-green-500 text-white hover:bg-green-600"
                          >
                            Completed
                          </button>
                        )}
                        {order.status !== 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, 'pending')}
                            className="text-xs px-3 py-1 rounded-full bg-yellow-500 text-white hover:bg-yellow-600"
                          >
                            Pending
                          </button>
                        )}
                        {order.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')}
                            className="text-xs px-3 py-1 rounded-full bg-red-500 text-white hover:bg-red-600"
                          >
                            Cancelled
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {isModalOpen && (
          <OrderFormModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSubmit={handleSubmitOrder}
            order={currentOrder}
            productsList={productsList}
            productsLoading={productsLoading}
            productsError={productsError}
          />
        )}
      </div>
    </div>
  )
}

export default OrdersPage
