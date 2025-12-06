import React, { useEffect, useState } from 'react'

function StockPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchProducts = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/products')
      if (!response.ok) {
        throw new Error('Gagal mengambil data produk dari server')
      }

      const data = await response.json()
      setProducts(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat memuat produk')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const handleAddStock = async () => {
    const productName = window.prompt('Nama Produk:')
    if (!productName) return

    const category = window.prompt('Kategori:')
    if (!category) return

    const initialStockStr = window.prompt('Stok Awal (angka):', '0')
    const initialStock = Number(initialStockStr)

    if (Number.isNaN(initialStock) || initialStock < 0) {
      window.alert('Stok awal tidak valid. Masukkan angka non-negatif.')
      return
    }

    try {
      setError('')
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: productName,
          category: category,
          stock: initialStock,
        }),
      })

      if (!response.ok) {
        throw new Error('Gagal menambah produk baru')
      }

      const newProduct = await response.json()
      setProducts((prev) => [newProduct, ...prev])
      window.alert(`Produk ${newProduct.name} berhasil ditambahkan dengan stok ${newProduct.stock}!`)
      fetchProducts() // Refresh the list
    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat menambah produk')
    }
  }

  const handleEditStock = async (product) => {
    // Ensure product object has an 'id' for the PATCH request
    if (!product.id) {
      console.error('Product ID is missing for edit operation', product);
      window.alert('Terjadi kesalahan: ID produk tidak ditemukan.');
      return;
    }
    const newStockStr = window.prompt('Stok produk (angka):', String(product.stock || 0))
    const newStock = Number(newStockStr)

    if (Number.isNaN(newStock) || newStock < 0) {
      window.alert('Stok tidak valid. Masukkan angka non-negatif.')
      return
    }

    try {
      setError('')
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: newStock }),
      })

      if (!response.ok) {
        throw new Error('Gagal mengupdate stok produk')
      }

      const updatedProduct = await response.json()
      setProducts((prev) =>
        prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
      )
      window.alert(`Stok untuk ${updatedProduct.name} berhasil diperbarui menjadi ${updatedProduct.stock}`)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat mengupdate stok')
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-pink-700">Stock Management</h2>
        <button
          className="px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-lg"
          onClick={handleAddStock}
        >
          + Add Stock
        </button>
      </div>

      <div className="bg-white shadow rounded-xl p-6">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-pink-100 text-left text-gray-700">
              <th className="p-3">Product</th>
              <th className="p-3">Category</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="5" className="p-3 text-center text-gray-600">
                  Memuat data stok...
                </td>
              </tr>
            )}

            {error && (
              <tr>
                <td colSpan="5" className="p-3 text-center text-red-700">
                  {error}
                </td>
              </tr>
            )}

            {!loading && !error && products.length === 0 && (
              <tr>
                <td colSpan="5" className="p-3 text-center text-gray-600">
                  Tidak ada produk yang ditemukan.
                </td>
              </tr>
            )}

            {products.map((product) => {
              const stockStatus = product.stock === 0 ? 'Out of Stock' : product.stock < 10 ? 'Low Stock' : 'Ready'
              const statusColor = product.stock === 0 ? 'bg-red-100 text-red-700' : product.stock < 10 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
              return (
                <tr key={product.id} className="border-b">
                  <td className="p-3 font-medium">{product.name}</td>
                  <td className="p-3 text-gray-600">{product.category}</td>
                  <td className="p-3">{product.stock}</td>
                  <td className="p-3">
                    <span className={`px-3 py-1 rounded-full text-sm ${statusColor}`}>
                      {stockStatus}
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      className="px-3 py-1 bg-pink-500 text-white rounded-lg text-sm hover:bg-pink-600"
                      onClick={() => handleEditStock(product)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default StockPage
