import React, { useCallback, useEffect, useState } from 'react'

function OrdersPage({ summary, summaryLoading, summaryError, refetchSummary }) {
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
              products: order.products || [], // Correctly map the products array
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
      refetchSummary() // Re-fetch summary after successful update
      // Removed fetchSummary() call, as parent (App.jsx) is responsible for refetching summary.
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

      // No longer decrement stock here, as it's handled by the backend after order creation
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      })

      if (!response.ok) {
        throw new Error(`Gagal ${isEditMode ? 'memperbarui' : 'menambahkan'} order`);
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
      refetchSummary() // Re-fetch summary after successful order creation/update
      // Removed fetchSummary() call, as parent (App.jsx) is responsible for refetching summary.
    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat memproses order')
    }
  }

  const OrderFormModal = ({ isOpen, onClose, onSubmit, order, productsList, productsLoading, productsError }) => {
    const [customerName, setCustomerName] = useState(order?.customer || '')
    const [status, setStatus] = useState(order?.status || 'pending')
    const [selectedProducts, setSelectedProducts] = useState(order?.products?.map(p => ({ productId: p.product_id, quantity: p.quantity })) || [{ productId: '', quantity: 1 }])

    const ORDER_STATUSES = ['pending', 'completed', 'cancelled']

    const handleProductChange = (index, productId) => {
      const newSelectedProducts = [...selectedProducts]
      newSelectedProducts[index].productId = productId
      setSelectedProducts(newSelectedProducts)
    }

    const handleQuantityChange = (index, quantity) => {
      const newSelectedProducts = [...selectedProducts]
      newSelectedProducts[index].quantity = Math.max(1, Number(quantity))
      setSelectedProducts(newSelectedProducts)
    }

    const handleAddProductField = () => {
      setSelectedProducts([...selectedProducts, { productId: '', quantity: 1 }])
    }

    const handleRemoveProductField = (index) => {
      const newSelectedProducts = selectedProducts.filter((_, i) => i !== index)
      setSelectedProducts(newSelectedProducts)
    }

    if (!isOpen) return null

    const isEditMode = !!order

    const handleSubmit = (e) => {
      e.preventDefault()
      if (!customerName || selectedProducts.length === 0) {
        window.alert('Harap isi nama pelanggan dan pilih setidaknya satu produk.')
        return
      }

      let totalCalculatedAmount = 0;
      const productsToSubmit = [];

      for (const item of selectedProducts) {
        const product = productsList.find(p => String(p.id) === String(item.productId));

        if (!product) {
          window.alert('Mohon pilih produk yang valid untuk semua item.');
          return;
        }
        if (item.quantity <= 0) {
          window.alert(`Jumlah untuk produk ${product.name} harus lebih dari 0.`);
          return;
        }
        if (product.available_stock < item.quantity) {
          window.alert(`Stok tidak cukup untuk produk ${product.name}. Tersedia: ${product.available_stock}, Diminta: ${item.quantity}`);
          return;
        }
        totalCalculatedAmount += product.price * item.quantity;
        productsToSubmit.push({ product_id: product.id, quantity: item.quantity });
      }

      onSubmit({
        ...order,
        customer_name: customerName,
        status,
        total_amount: totalCalculatedAmount,
        products: productsToSubmit,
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
              {selectedProducts.map((item, index) => (
                <div key={index} className="flex items-center space-x-2 mb-2">
                  {productsLoading ? (
                    <p>Memuat produk...</p>
                  ) : productsError ? (
                    <p className="text-red-500">Error memuat produk: {productsError}</p>
                  ) : (
                    <select
                      value={item.productId}
                      onChange={e => handleProductChange(index, e.target.value)}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                      required
                    >
                      <option value="">Pilih Produk</option>
                      {productsList.map(product => (
                        <option
                          key={product.id}
                          value={product.id}
                          disabled={product.available_stock <= 0}
                        >
                          {product.name} (Stok: {product.available_stock}{product.available_stock <= 0 ? ' - Sold Out' : ''})
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={e => handleQuantityChange(index, e.target.value)}
                    className="mt-1 block w-20 border border-gray-300 rounded-md shadow-sm p-2"
                    min="1"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveProductField(index)}
                    className="px-2 py-1 bg-red-500 text-white rounded-md hover:bg-red-600"
                  >
                    X
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={handleAddProductField}
                className="mt-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
              >
                Tambah Produk Lain
              </button>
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
            {/* Remove Total Harga input as it will be calculated dynamically */}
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

  // No longer needed since summary data is passed as props from App.jsx
  // const totalOrders = orders.length
  // const completedCount = orders.filter((o) => o.status === 'completed').length
  // const pendingCount = orders.filter((o) => o.status === 'pending').length
  // const cancelledCount = orders.filter((o) => o.status === 'cancelled').length

  const filteredOrders = orders.filter((order) => {
    if (filterStatus === 'all') return true
    return order.status === filterStatus
  })

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="relative overflow-hidden rounded-2xl shadow bg-gradient-to-br from-pink-400 to-pink-600 text-white p-6 flex flex-col justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-1">Orders Overview</h1>
          <p className="text-sm text-pink-50">
            Pantau pesanan masuk, status, dan pendapatan langsung dari satu tempat.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 mt-4">
            <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Daily Revenue</p>
              <h2 className="text-2xl font-bold mt-1 text-blue-600">{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(summary?.dailyRevenue || 0)}</h2>
            </div>
            <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Monthly Revenue</p>
              <h2 className="text-2xl font-bold mt-1 text-purple-600">{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(summary?.monthlyRevenue || 0)}</h2>
            </div>
            <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
              <p className="text-xs text-gray-500 uppercase tracking-wide">TOTAL ORDER</p>
              <h2 className="text-2xl font-bold mt-1">{summary?.totalOrders || 0}</h2>
            </div>
            <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
              <p className="text-xs text-gray-500 uppercase tracking-wide">COMPLETED</p>
              <h2 className="text-2xl font-bold mt-1 text-green-600">{summary?.completedOrders || 0}</h2>
            </div>
            <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
              <p className="text-xs text-gray-500 uppercase tracking-wide">PENDING</p>
              <h2 className="text-2xl font-bold mt-1 text-yellow-500">{summary?.pendingOrders || 0}</h2>
            </div>
            <div className="p-4 bg-white rounded-xl shadow flex flex-col justify-between">
              <p className="text-xs text-gray-500 uppercase tracking-wide">CANCELLED</p>
              <h2 className="text-2xl font-bold mt-1 text-red-500">{summary?.cancelledOrders || 0}</h2>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        {(loading || summaryLoading) && (
          <div className="text-xs md:text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            Memuat data orders dari server...
          </div>
        )}

        {(error || summaryError) && (
          <div className="text-xs md:text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error || summaryError}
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
            <h3 className="text-xl font-semibold">Pesanan Terbaru</h3>
            <p className="text-xs text-gray-500">({orders.length}) pesanan terbaru ditampilkan di sini.</p>
          </div>
          <button
            type="button"
            onClick={handleAddOrder}
            className="px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-lg"
          >
            Tambah Order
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
          <table className="min-w-full lg:min-w-[1200px] divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                <th scope="col" className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                <th scope="col" className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th scope="col" className="px-8 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Harga</th>
                <th scope="col" className="px-8 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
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
                    <td className="px-3">
                      {order.products && order.products.length > 0 ? (
                        <ul>
                          {order.products.map((item, idx) => (
                            <li key={idx}>{item.product_name} ({item.quantity})</li>
                          ))}
                        </ul>
                      ) : (
                        order.product // Fallback for old order format
                      )}
                    </td>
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
                    <td className="px-3 font-medium">
                      {new Intl.NumberFormat('id-ID', {
                        style: 'currency',
                        currency: 'IDR',
                        maximumFractionDigits: 0,
                      }).format(order.total)}
                    </td>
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
