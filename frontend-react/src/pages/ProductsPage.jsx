import React, { useEffect, useState } from 'react'

function ProductsPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false)
  const [newProductData, setNewProductData] = useState({
    name: '',
    description: '',
    category: '',
    price: '',
    imageUrl: null,
    imageFile: null,
    available_stock: '',
  })


  const formatPrice = (price) => {
    const num = typeof price === 'number' ? price : Number(price ?? 0)
    if (!num || Number.isNaN(num)) return 'Rp 0'
    return num.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
  }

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

  const handleAddProductSubmit = async (productData) => {
    const name = productData.name.trim()
    if (!name) {
      window.alert('Nama produk wajib diisi')
      return
    }

    const price = Number(productData.price)
    if (!price || Number.isNaN(price)) {
      window.alert('Harga tidak valid')
      return
    }

    const available_stock = Number(productData.available_stock)
    if (Number.isNaN(available_stock)) {
      window.alert('Stok tersedia tidak valid')
      return
    }

    try {
      setError('')

      let imageUrl = productData.imageUrl
      if (productData.imageFile) {
        const formData = new FormData()
        formData.append('image', productData.imageFile)

        const uploadRes = await fetch('/api/products/upload-image', {
          method: 'POST',
          body: formData,
        })

        if (!uploadRes.ok) {
          throw new Error('Gagal mengupload gambar produk')
        }

        const uploadData = await uploadRes.json()
        imageUrl = uploadData.imageUrl
      }

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: productData.description, 
          category: productData.category,
          price,
          status: 'active',
          imageUrl,
          available_stock: available_stock,
          materials: productData.materials,
        }),
      })

      if (!response.ok) {
        throw new Error('Gagal menambah produk baru')
      }

      const newProduct = await response.json()
      setProducts((prev) => [newProduct, ...prev])
      closeAddProductModal()

    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat menambah produk')
    }
  }


  const handleEdit = async (product) => {
    // Mendapatkan nilai baru dari prompt
    const newName = window.prompt('Nama produk:', product.name)
    if (!newName) return

    const newPriceStr = window.prompt('Harga produk (angka):', String(product.price))
    const newPrice = Number(newPriceStr)
    if (!newPrice || Number.isNaN(newPrice)) {
      window.alert('Harga tidak valid')
      return
    }
    
    // Prompt untuk Deskripsi dan Stok
    const newDescription = window.prompt('Deskripsi produk:', product.description || '')
    const newAvailableStockStr = window.prompt('Produk Tersedia (angka):', String(product.available_stock || 0))
    const newAvailableStock = Number(newAvailableStockStr)
    if (Number.isNaN(newAvailableStock)) {
      window.alert('Stok tersedia tidak valid')
      return
    }

    try {
      setError('')
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            name: newName, 
            price: newPrice,
            description: newDescription,
            available_stock: newAvailableStock
        }),
      })

      if (!response.ok) {
        throw new Error('Gagal mengupdate produk')
      }

      const updated = await response.json()
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat mengupdate produk')
    }
  }

  const handleDeleteProduct = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        setError('')
        const response = await fetch(`/api/products/${productId}`, {
          method: 'DELETE',
        })

        if (!response.ok) {
          throw new Error('Gagal menghapus produk')
        }

        setProducts((prev) => prev.filter((p) => p.id !== productId))
        alert('Produk berhasil dihapus!')
      } catch (err) {
        console.error(err)
        setError(err.message || 'Terjadi kesalahan saat menghapus produk')
      }
    }
  }

  const handleAddProductClick = () => {
    setIsAddProductModalOpen(true)
  }

  const closeAddProductModal = () => {
    setIsAddProductModalOpen(false)
    setNewProductData({
      name: '',
      description: '',
      category: '',
      price: '',
      imageUrl: null,
      imageFile: null,
      available_stock: '',
    })
  }

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold text-pink-700 mb-4">Product</h2>

      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-semibold text-gray-800">Daftar Produk</h3>
        <button
          onClick={handleAddProductClick}
          className="bg-pink-500 hover:bg-pink-600 text-white font-bold py-2 px-4 rounded-lg shadow-md"
        >
          Tambah Produk
        </button>
      </div>

      {loading && (
        <div className="mb-4 text-xs md:text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
          Memuat data produk dari server...
        </div>
      )}

      {error && (
        <div className="mb-4 text-xs md:text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

            <ProductFormModal
                isOpen={isAddProductModalOpen}
                onClose={closeAddProductModal}
                onSubmit={handleAddProductSubmit}
                productData={newProductData}
                setProductData={setNewProductData}
            />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <div key={product.id} className="bg-white shadow rounded-xl p-4">
            <img
              src={product.imageUrl || 'https://via.placeholder.com/400x300?text=No+Image'}
              className="rounded-lg mb-3 w-full h-48 object-cover"
              alt={product.name}
            />
            <h3 className="text-lg font-bold">{product.name}</h3>
            {/* Menampilkan kategori (jika ada) */}
            {product.category && <p className="text-sm text-pink-600 font-semibold">{product.category}</p>}
            {product.description && <p className="text-gray-600 text-sm mt-1">Produk Tersedia: {product.available_stock}</p>}
            <p className="text-pink-600 font-bold mt-2">{formatPrice(product.price)}</p>
            <div className="flex flex-col sm:flex-row gap-2 mt-3">
                        <button
                            type="button"
                            className="mt-3 w-full bg-pink-500 hover:bg-pink-600 text-white py-2 rounded-lg text-sm font-semibold"
                            onClick={() => handleEdit(product)}
                        >
                            Edit
                        </button>
                        <button
                            type="button"
                            className="mt-2 w-full bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg text-sm font-semibold flex items-center justify-center"
                            onClick={() => handleDeleteProduct(product.id)}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-1">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.927a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.147-2.007-2.249h-3.372c-1.1.102-2.007 1.169-2.007 2.249v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                            </svg>
                            Delete
                        </button>
                    </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const ProductFormModal = ({ isOpen, onClose, onSubmit, productData, setProductData }) => {
    const CATEGORIES = ['Bouquet', 'Artificial', 'Fresh Flowers', 'Hampers', 'Other']; // Example categories
    const [rawMaterials, setRawMaterials] = useState([]);
    const [selectedMaterials, setSelectedMaterials] = useState([{ raw_material_id: '', quantity_used: '' }]);

    useEffect(() => {
        if (isOpen) {
            const fetchRawMaterials = async () => {
                try {
                    const response = await fetch('/api/raw-materials');
                    if (!response.ok) {
                        throw new Error('Failed to fetch raw materials');
                    }
                    const data = await response.json();
                    setRawMaterials(data);
                } catch (err) {
                    console.error("Error fetching raw materials:", err);
                }
            };
            fetchRawMaterials();
        }
    }, [isOpen]);

    const handleMaterialChange = (index, field, value) => {
        const newSelectedMaterials = [...selectedMaterials];
        newSelectedMaterials[index][field] = value;
        setSelectedMaterials(newSelectedMaterials);
    };

    const handleAddMaterialField = () => {
        setSelectedMaterials([...selectedMaterials, { raw_material_id: '', quantity_used: '' }]);
    };

    const handleRemoveMaterialField = (index) => {
        const newSelectedMaterials = selectedMaterials.filter((_, i) => i !== index);
        setSelectedMaterials(newSelectedMaterials);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        setProductData({ ...productData, imageFile: file, imageUrl: file ? URL.createObjectURL(file) : null });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        for (const material of selectedMaterials) {
            const rawMaterial = rawMaterials.find(rm => String(rm.id) === String(material.raw_material_id));
            if (rawMaterial && Number(material.quantity_used) > Number(rawMaterial.total_stock)) {
                alert(`Stok ${rawMaterial.item_name} tidak cukup. Stok tersedia: ${rawMaterial.total_stock} ${rawMaterial.unit}`);
                return;
            }
        }

        await onSubmit({ ...productData, materials: selectedMaterials });
    };

    return (
        <div className={`fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full ${isOpen ? 'block' : 'hidden'}`}>
            <div className="relative top-20 mx-auto p-5 border w-[500px] shadow-lg rounded-md bg-white">
                <h3 className="text-lg font-bold mb-4">Tambah Produk Baru</h3>
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label htmlFor="name" className="block text-gray-700 text-sm font-bold mb-2">Nama Produk</label>
                        <input
                            type="text"
                            id="name"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={productData.name}
                            onChange={(e) => setProductData({ ...productData, name: e.target.value })}
                            placeholder="Contoh: Pink Daisy Bouquet"
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="category" className="block text-gray-700 text-sm font-bold mb-2">Jenis / Kategori</label>
                        <select
                            id="category"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={productData.category}
                            onChange={(e) => setProductData({ ...productData, category: e.target.value })}
                            required
                        >
                            {CATEGORIES.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="price" className="block text-gray-700 text-sm font-bold mb-2">Harga (Rp)</label>
                        <input
                            type="number"
                            id="price"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={productData.price}
                            onChange={(e) => setProductData({ ...productData, price: e.target.value })}
                            min="0"
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="product-image" className="block text-gray-700 text-sm font-bold mb-2">Gambar (dari device)</label>
                        <input
                            type="file"
                            id="product-image"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100"
                        />
                        {productData.imageUrl && (
                            <img src={productData.imageUrl} alt="Preview" className="mt-2 h-20 w-20 object-cover rounded" />
                        )}
                    </div>
                    <div className="mb-4">
                        <label htmlFor="description" className="block text-gray-700 text-sm font-bold mb-2">Deskripsi Produk</label>
                        <textarea
                            id="description"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline h-20"
                            value={productData.description}
                            onChange={(e) => setProductData({ ...productData, description: e.target.value })}
                            placeholder="Jelaskan detail produk, bahan, ukuran, dan kegunaannya."
                        ></textarea>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="available_stock" className="block text-gray-700 text-sm font-bold mb-2">Produk Tersedia</label>
                        <input
                            type="number"
                            id="available_stock"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={productData.available_stock}
                            onChange={(e) => setProductData({ ...productData, available_stock: e.target.value })}
                            min="0"
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label className="block text-gray-700 text-sm font-bold mb-2">Bahan-bahan Produk</label>
                        {selectedMaterials.map((material, index) => (
                            <div key={index} className="flex items-center mb-2">
                                <select
                                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline mr-2"
                                    value={material.raw_material_id}
                                    onChange={(e) => handleMaterialChange(index, 'raw_material_id', e.target.value)}
                                    required
                                >
                                    <option value="">Pilih Bahan</option>
                                    {rawMaterials.map(rm => (
                                        <option key={rm.id} value={rm.id}>
                                            {rm.item_name} (Stok: {rm.total_stock} {rm.unit})
                                        </option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline mr-2"
                                    placeholder="Jumlah"
                                    value={material.quantity_used}
                                    onChange={(e) => handleMaterialChange(index, 'quantity_used', e.target.value)}
                                    min="1"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => handleRemoveMaterialField(index)}
                                    className="bg-red-500 text-white px-3 py-1 rounded-md hover:bg-red-600"
                                >
                                    X
                                </button>
                            </div>
                        ))}
                        <button
                            type="button"
                            onClick={handleAddMaterialField}
                            className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 mt-2"
                        >
                            Tambah Bahan Lain
                        </button>
                    </div>
                    <div className="flex items-center justify-end mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md mr-2 hover:bg-gray-400"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="bg-pink-500 text-white px-4 py-2 rounded-md hover:bg-pink-600"
                        >
                            Tambah Produk
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProductsPage